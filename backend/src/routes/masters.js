const express = require('express');
const db = require('../db');
const { authenticate, checkClientQuota } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// --- CLIENTS ---
router.get('/clients', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM clients WHERE user_id = $1 ORDER BY client_name ASC', [req.user.id]);
  res.json(rows);
});

router.post('/clients', checkClientQuota, async (req, res) => {
  const { client_name, address, state_code, gstin, email, phone, default_po_ref } = req.body;
  const { rows } = await db.query(
    `INSERT INTO clients (user_id, client_name, address, state_code, gstin, email, phone, default_po_ref)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [req.user.id, client_name, address, state_code || '09-UTTAR PRADESH', gstin, email, phone, default_po_ref || 'Not Applicable']
  );
  res.status(201).json(rows[0]);
});

router.post('/clients/import', checkClientQuota, async (req, res) => {
  const { clients } = req.body;
  if (!Array.isArray(clients) || !clients.length) {
    return res.status(400).json({ error: 'No client rows provided.' });
  }
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const inserted = [];
    for (const c of clients) {
      if (!c.client_name) continue;
      const { rows } = await client.query(
        `INSERT INTO clients (user_id, client_name, address, state_code, gstin, email, phone, default_po_ref)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [req.user.id, c.client_name, c.address || '', c.state_code || '09-UTTAR PRADESH', c.gstin || '', c.email || '', c.phone || '', c.default_po_ref || 'Not Applicable']
      );
      inserted.push(rows[0]);
    }
    await client.query('COMMIT');
    res.status(201).json({ imported: inserted.length, rows: inserted });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'CSV client import failed.' });
  } finally {
    client.release();
  }
});

router.delete('/clients/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM clients WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: 'Cannot delete client with existing bills.' });
  }
});

// --- CHALLAN & SERVICE MASTERS ---
router.get('/items', async (req, res) => {
  const { type } = req.query;
  const params = [req.user.id];
  let sql = 'SELECT * FROM item_masters WHERE user_id = $1';
  if (type === 'CHALLAN' || type === 'SERVICE') {
    sql += ' AND item_type = $2';
    params.push(type);
  }
  sql += ' ORDER BY item_type, name ASC';
  const { rows } = await db.query(sql, params);
  res.json(rows);
});

router.post('/items', async (req, res) => {
  const { item_type, name, hsn_sac, uom, default_rate, gst_rate } = req.body;
  const { rows } = await db.query(
    `INSERT INTO item_masters (user_id, item_type, name, hsn_sac, uom, default_rate, gst_rate)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [req.user.id, item_type, name, hsn_sac || '0', uom || 'NOS', default_rate || 0, gst_rate || 0]
  );
  res.status(201).json(rows[0]);
});

router.post('/items/import', async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'No item rows provided.' });
  }
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const inserted = [];
    for (const it of items) {
      if (!it.name) continue;
      const itemType = (it.item_type || 'SERVICE').toUpperCase() === 'CHALLAN' ? 'CHALLAN' : 'SERVICE';
      const { rows } = await client.query(
        `INSERT INTO item_masters (user_id, item_type, name, hsn_sac, uom, default_rate, gst_rate)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [req.user.id, itemType, it.name, it.hsn_sac || '0', it.uom || 'NOS', Number(it.default_rate) || 0, Number(it.gst_rate) || 0]
      );
      inserted.push(rows[0]);
    }
    await client.query('COMMIT');
    res.status(201).json({ imported: inserted.length, rows: inserted });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'CSV master import failed.' });
  } finally {
    client.release();
  }
});

router.delete('/items/:id', async (req, res) => {
  await db.query('DELETE FROM item_masters WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  res.json({ deleted: true });
});

const FALLBACK_GST_STATES = [
  ['01', 'JAMMU AND KASHMIR'], ['02', 'HIMACHAL PRADESH'], ['03', 'PUNJAB'],
  ['04', 'CHANDIGARH'], ['05', 'UTTARAKHAND'], ['06', 'HARYANA'],
  ['07', 'DELHI'], ['08', 'RAJASTHAN'], ['09', 'UTTAR PRADESH'],
  ['10', 'BIHAR'], ['11', 'SIKKIM'], ['12', 'ARUNACHAL PRADESH'],
  ['13', 'NAGALAND'], ['14', 'MANIPUR'], ['15', 'MIZORAM'],
  ['16', 'TRIPURA'], ['17', 'MEGHALAYA'], ['18', 'ASSAM'],
  ['19', 'WEST BENGAL'], ['20', 'JHARKHAND'], ['21', 'ODISHA'],
  ['22', 'CHHATTISGARH'], ['23', 'MADHYA PRADESH'], ['24', 'GUJARAT'],
  ['26', 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU'], ['27', 'MAHARASHTRA'],
  ['29', 'KARNATAKA'], ['30', 'GOA'], ['31', 'LAKSHADWEEP'],
  ['32', 'KERALA'], ['33', 'TAMIL NADU'], ['34', 'PUDUCHERRY'],
  ['35', 'ANDAMAN AND NICOBAR ISLANDS'], ['36', 'TELANGANA'],
  ['37', 'ANDHRA PRADESH'], ['38', 'LADAKH'], ['97', 'OTHER TERRITORY']
].map(([code, state_name]) => ({ code, state_name, label: `${code}-${state_name}` }));

// --- GST STATE CODES MASTER ---
router.get('/states', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT code, state_name, label FROM gst_states ORDER BY code ASC');
    if (rows.length) return res.json(rows);
    return res.json(FALLBACK_GST_STATES);
  } catch (err) {
    console.warn('gst_states table not found yet; serving built-in fallback list. Run database/migration_gst_states.sql on Neon.');
    return res.json(FALLBACK_GST_STATES);
  }
});

module.exports = router;

