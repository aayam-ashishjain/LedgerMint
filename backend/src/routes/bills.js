const express = require('express');
const db = require('../db');
const { authenticate, checkBillQuota } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

async function generateBillNumber(client, userId, billType) {
  const prof = await client.query('SELECT invoice_prefix, reimb_prefix FROM firm_profiles WHERE user_id = $1', [userId]);
  const prefix = billType === 'REIMBURSEMENT'
    ? (prof.rows[0]?.reimb_prefix || 'REIM')
    : (prof.rows[0]?.invoice_prefix || 'INV');

  const now = new Date();
  const fyStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const fy = `${fyStart}-${String((fyStart + 1) % 100).padStart(2, '0')}`;

  const countRes = await client.query(
    'SELECT COUNT(*)::int AS cnt FROM bills WHERE user_id = $1 AND bill_type = $2',
    [userId, billType]
  );
  const seq = String(countRes.rows[0].cnt + 1).padStart(4, '0');
  return `${prefix}-${fy}-${seq}`;
}

// List all bills with client name
router.get('/', async (req, res) => {
  const { rows } = await db.query(
    `SELECT b.*, c.client_name, c.gstin AS client_gstin
     FROM bills b
     JOIN clients c ON c.id = b.client_id
     WHERE b.user_id = $1
     ORDER BY b.bill_date DESC, b.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
});

// Get full bill for Print / PDF view
router.get('/:id', async (req, res) => {
  const billRes = await db.query(
    `SELECT b.*, c.client_name, c.address AS client_address, c.state_code AS client_state, c.gstin AS client_gstin
     FROM bills b
     JOIN clients c ON c.id = b.client_id
     WHERE b.id = $1 AND b.user_id = $2`,
    [req.params.id, req.user.id]
  );
  if (!billRes.rows.length) return res.status(404).json({ error: 'Bill not found.' });

  const bill = billRes.rows[0];
  const itemsRes = await db.query('SELECT * FROM bill_items WHERE bill_id = $1', [bill.id]);
  const firmRes = await db.query('SELECT * FROM firm_profiles WHERE user_id = $1', [req.user.id]);

  let bank = null;
  if (bill.bank_account_id) {
    const bankRes = await db.query('SELECT * FROM bank_accounts WHERE id = $1', [bill.bank_account_id]);
    bank = bankRes.rows[0] || null;
  } else {
    const purpose = bill.bill_type === 'REIMBURSEMENT' ? 'REIMBURSEMENT' : 'PROFESSIONAL_FEES';
    const bankRes = await db.query(
      'SELECT * FROM bank_accounts WHERE user_id = $1 AND account_purpose = $2 ORDER BY is_default DESC LIMIT 1',
      [req.user.id, purpose]
    );
    bank = bankRes.rows[0] || null;
  }

  res.json({ bill, items: itemsRes.rows, firm: firmRes.rows[0] || {}, bank });
});

// Create Single Invoice or Reimbursement Memo
router.post('/', checkBillQuota, async (req, res) => {
  const { client_id, bank_account_id, bill_type, bill_date, po_reference, place_of_supply, gst_type, items } = req.body;
  if (!client_id || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'Client and at least one line item are required.' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const billNumber = req.body.bill_number || await generateBillNumber(client, req.user.id, bill_type);

    let subtotal = 0;
    let totalGst = 0;
    const computedItems = items.map((it) => {
      const qty = Number(it.qty) || 1;
      const unitRate = Number(it.unit_rate) || 0;
      const base = qty * unitRate;
      const gstRate = bill_type === 'REIMBURSEMENT' ? (Number(it.gst_rate) || 0) : (Number(it.gst_rate) || 0);
      const gstAmt = +(base * (gstRate / 100)).toFixed(2);
      const lineTotal = +(base + gstAmt).toFixed(2);
      subtotal += base;
      totalGst += gstAmt;
      return { ...it, qty, unitRate, gstRate, gstAmt, lineTotal };
    });

    const totalAmount = +(subtotal + totalGst).toFixed(2);

    const billRes = await client.query(
      `INSERT INTO bills (
         user_id, client_id, bank_account_id, bill_type, bill_number, bill_date,
         po_reference, place_of_supply, gst_type, subtotal, total_gst, total_amount
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        req.user.id, client_id, bank_account_id || null, bill_type, billNumber,
        bill_date || new Date().toISOString().slice(0, 10),
        po_reference || 'Not Applicable', place_of_supply || '09-UTTAR PRADESH',
        gst_type || 'CGST_SGST', subtotal.toFixed(2), totalGst.toFixed(2), totalAmount.toFixed(2)
      ]
    );
    const bill = billRes.rows[0];

    for (const it of computedItems) {
      await client.query(
        `INSERT INTO bill_items (bill_id, source_type, master_id, description, hsn_sac, qty, uom, unit_rate, gst_rate, gst_amount, line_total)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [bill.id, it.source_type || 'SERVICE', it.master_id || null, it.description, it.hsn_sac || '0', it.qty, it.uom || 'NOS', it.unitRate, it.gstRate, it.gstAmt, it.lineTotal]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(bill);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to create bill.' });
  } finally {
    client.release();
  }
});

// Batch Challan Billing: Raise a bill with a challan for multiple clients in 1 transaction
router.post('/batch-challan', checkBillQuota, async (req, res) => {
  const { bill_date, entries } = req.body;
  // entries: [{ client_id, source_type, master_id, description, unit_rate, gst_rate }]
  if (!Array.isArray(entries) || !entries.length) {
    return res.status(400).json({ error: 'Provide at least one client challan entry.' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const createdBills = [];

    for (const entry of entries) {
      const billNumber = await generateBillNumber(client, req.user.id, 'REIMBURSEMENT');
      const unitRate = Number(entry.unit_rate) || 0;
      const gstRate = Number(entry.gst_rate) || 0;
      const gstAmt = +(unitRate * (gstRate / 100)).toFixed(2);
      const totalAmt = +(unitRate + gstAmt).toFixed(2);

      const billRes = await client.query(
        `INSERT INTO bills (user_id, client_id, bill_type, bill_number, bill_date, gst_type, subtotal, total_gst, total_amount)
         VALUES ($1,$2,'REIMBURSEMENT',$3,$4,'CGST_SGST',$5,$6,$7) RETURNING *`,
        [req.user.id, entry.client_id, billNumber, bill_date || new Date().toISOString().slice(0, 10), unitRate, gstAmt, totalAmt]
      );
      const bill = billRes.rows[0];

      await client.query(
        `INSERT INTO bill_items (bill_id, source_type, master_id, description, hsn_sac, qty, uom, unit_rate, gst_rate, gst_amount, line_total)
         VALUES ($1,$2,$3,$4,'0',1,'NOS',$5,$6,$7,$8)`,
        [bill.id, entry.source_type || 'CHALLAN', entry.master_id || null, entry.description, unitRate, gstRate, gstAmt, totalAmt]
      );
      createdBills.push(bill);
    }

    await client.query('COMMIT');
    res.status(201).json({ created: createdBills.length, bills: createdBills });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Batch challan transaction failed.' });
  } finally {
    client.release();
  }
});

router.delete('/:id', async (req, res) => {
  await db.query('DELETE FROM bills WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  res.json({ deleted: true });
});

module.exports = router;
