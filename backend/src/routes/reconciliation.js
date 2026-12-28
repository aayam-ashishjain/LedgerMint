const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// List imported bank credit transactions
router.get('/transactions', async (req, res) => {
  const { rows } = await db.query(
    `SELECT * FROM bank_transactions WHERE user_id = $1 ORDER BY txn_date DESC, imported_at DESC`,
    [req.user.id]
  );
  res.json(rows);
});

// Import Bank Statement CSV rows (credits only)
router.post('/import', async (req, res) => {
  const { transactions } = req.body;
  if (!Array.isArray(transactions) || !transactions.length) {
    return res.status(400).json({ error: 'No bank transactions provided.' });
  }
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const inserted = [];
    for (const t of transactions) {
      const credit = Number(t.credit_amount) || 0;
      if (credit <= 0) continue;
      const { rows } = await client.query(
        `INSERT INTO bank_transactions (user_id, txn_date, narration, reference_no, credit_amount, unallocated_amount)
         VALUES ($1,$2,$3,$4,$5,$5) RETURNING *`,
        [req.user.id, t.txn_date || new Date().toISOString().slice(0, 10), t.narration || '', t.reference_no || '', credit]
      );
      inserted.push(rows[0]);
    }
    await client.query('COMMIT');
    res.status(201).json({ imported: inserted.length, transactions: inserted });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Bank statement import failed.' });
  } finally {
    client.release();
  }
});

// Map Bank Transaction against a Bill (with optional TDS deduction)
router.post('/map', async (req, res) => {
  const { bank_txn_id, bill_id, allocated_amount, tds_deducted } = req.body;
  const alloc = Number(allocated_amount) || 0;
  const tds = Number(tds_deducted) || 0;
  if (alloc <= 0) return res.status(400).json({ error: 'Allocated amount must be > 0.' });

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const txnRes = await client.query(
      'SELECT * FROM bank_transactions WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [bank_txn_id, req.user.id]
    );
    if (!txnRes.rows.length) throw new Error('Bank transaction not found.');
    if (Number(txnRes.rows[0].unallocated_amount) < alloc) {
      throw new Error('Allocated amount exceeds unallocated bank credit.');
    }

    const billRes = await client.query(
      'SELECT * FROM bills WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [bill_id, req.user.id]
    );
    if (!billRes.rows.length) throw new Error('Bill not found.');

    await client.query(
      `INSERT INTO bill_reconciliations (bank_txn_id, bill_id, allocated_amount, tds_deducted)
       VALUES ($1,$2,$3,$4)`,
      [bank_txn_id, bill_id, alloc, tds]
    );

    await client.query(
      'UPDATE bank_transactions SET unallocated_amount = unallocated_amount - $1 WHERE id = $2',
      [alloc, bank_txn_id]
    );

    const newPaid = Number(billRes.rows[0].amount_paid) + alloc + tds;
    const total = Number(billRes.rows[0].total_amount);
    const newStatus = newPaid >= total - 0.01 ? 'PAID' : 'PARTIAL';

    await client.query(
      'UPDATE bills SET amount_paid = $1, status = $2 WHERE id = $3',
      [newPaid.toFixed(2), newStatus, bill_id]
    );

    await client.query('COMMIT');
    res.json({ reconciled: true, bill_status: newStatus, amount_paid: newPaid });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message || 'Reconciliation failed.' });
  } finally {
    client.release();
  }
});

module.exports = router;
