const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireAdmin);

// Platform-wide KPIs
router.get('/stats', async (req, res) => {
  const { rows } = await db.query(`
    SELECT
      (SELECT COUNT(*)::int FROM users WHERE role = 'USER') AS total_firms,
      (SELECT COUNT(*)::int FROM users WHERE role = 'USER' AND status = 'PENDING') AS pending_firms,
      (SELECT COUNT(*)::int FROM users WHERE role = 'USER' AND status = 'APPROVED') AS approved_firms,
      (SELECT COUNT(*)::int FROM users WHERE role = 'USER' AND status = 'SUSPENDED') AS suspended_firms,
      (SELECT COUNT(*)::int FROM users WHERE role = 'USER' AND plan = 'PAID') AS paid_firms,
      (SELECT COUNT(*)::int FROM bills) AS total_bills_platform
  `);
  res.json(rows[0]);
});

// List all registered firms with usage & status
router.get('/users', async (req, res) => {
  const { rows } = await db.query(
    `SELECT u.id, u.email, u.role, u.plan, u.status, u.approved_at, u.plan_activated_at, u.last_login_at, u.created_at,
            fp.firm_name, fp.phone, fp.gstin,
            (SELECT COUNT(*)::int FROM clients c WHERE c.user_id = u.id) AS client_count,
            (SELECT COUNT(*)::int FROM bills b WHERE b.user_id = u.id) AS total_bills,
            (SELECT COUNT(*)::int FROM bills b WHERE b.user_id = u.id AND b.bill_date >= date_trunc('quarter', CURRENT_DATE)) AS quarter_bills
     FROM users u
     LEFT JOIN firm_profiles fp ON fp.user_id = u.id
     ORDER BY
       CASE WHEN u.status = 'PENDING' THEN 0 ELSE 1 END,
       u.created_at DESC`
  );
  res.json(rows);
});

// Approve or Suspend a firm's setup
router.patch('/users/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!['PENDING', 'APPROVED', 'SUSPENDED'].includes(status)) {
    return res.status(400).json({ error: 'Status must be PENDING, APPROVED, or SUSPENDED.' });
  }
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot change your own Admin status.' });
  }
  const approvedAt = status === 'APPROVED' ? new Date() : null;
  const { rows } = await db.query(
    `UPDATE users
     SET status = $1,
         approved_at = COALESCE(approved_at, $2)
     WHERE id = $3
     RETURNING id, email, status, approved_at`,
    [status, approvedAt, req.params.id]
  );
  res.json(rows[0]);
});

// Upgrade or Downgrade package (FREE <-> PAID)
router.patch('/users/:id/plan', async (req, res) => {
  const { plan } = req.body;
  if (!['FREE', 'PAID'].includes(plan)) {
    return res.status(400).json({ error: 'Plan must be FREE or PAID.' });
  }
  const activatedAt = plan === 'PAID' ? new Date() : null;
  const { rows } = await db.query(
    `UPDATE users
     SET plan = $1, plan_activated_at = $2
     WHERE id = $3
     RETURNING id, email, plan, plan_activated_at`,
    [plan, activatedAt, req.params.id]
  );
  res.json(rows[0]);
});

// Reset a user's password (for support)
router.post('/users/:id/reset-password', async (req, res) => {
  const { new_password } = req.body;
  if (!new_password || new_password.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  const hash = await bcrypt.hash(new_password, 10);
  await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.params.id]);
  res.json({ updated: true });
});

// List all clients belonging to a specific firm (for granular Admin management)
router.get('/users/:id/clients', async (req, res) => {
  const { rows } = await db.query(
    `SELECT c.id, c.client_name, c.gstin, c.email, c.phone, c.state_code, c.created_at,
            (SELECT COUNT(*)::int FROM bills b WHERE b.client_id = c.id) AS bill_count,
            (SELECT COALESCE(SUM(b.total_amount), 0)::numeric(12,2) FROM bills b WHERE b.client_id = c.id) AS total_billed
     FROM clients c
     WHERE c.user_id = $1
     ORDER BY c.client_name ASC`,
    [req.params.id]
  );
  res.json(rows);
});

// Permanently remove an individual client AND all their bills/reconciliations
router.delete('/clients/:clientId', async (req, res) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    // Delete bills for this client first (cascades bill_items & bill_reconciliations)
    const billsDeleted = await client.query('DELETE FROM bills WHERE client_id = $1', [req.params.clientId]);
    const clientDeleted = await client.query(
      'DELETE FROM clients WHERE id = $1 RETURNING id, client_name',
      [req.params.clientId]
    );
    await client.query('COMMIT');
    if (!clientDeleted.rowCount) {
      return res.status(404).json({ error: 'Client not found.' });
    }
    res.json({
      deleted: true,
      client_name: clientDeleted.rows[0].client_name,
      bills_removed: billsDeleted.rowCount
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to remove client and their content.' });
  } finally {
    client.release();
  }
});

// Permanently remove a firm/user AND wipe ALL their content across every table
router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own Admin account.' });
  }
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    // Explicit FK-safe purge order
    await client.query(
      'DELETE FROM bill_reconciliations WHERE bill_id IN (SELECT id FROM bills WHERE user_id = $1)',
      [req.params.id]
    );
    await client.query(
      'DELETE FROM bill_items WHERE bill_id IN (SELECT id FROM bills WHERE user_id = $1)',
      [req.params.id]
    );
    await client.query('DELETE FROM bills WHERE user_id = $1', [req.params.id]);
    await client.query('DELETE FROM bank_transactions WHERE user_id = $1', [req.params.id]);
    await client.query('DELETE FROM clients WHERE user_id = $1', [req.params.id]);
    await client.query('DELETE FROM item_masters WHERE user_id = $1', [req.params.id]);
    await client.query('DELETE FROM bank_accounts WHERE user_id = $1', [req.params.id]);
    await client.query('DELETE FROM firm_profiles WHERE user_id = $1', [req.params.id]);
    const result = await client.query('DELETE FROM users WHERE id = $1 RETURNING email', [req.params.id]);
    await client.query('COMMIT');
    if (!result.rowCount) return res.status(404).json({ error: 'User not found.' });
    res.json({ deleted: true, email: result.rows[0].email });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to remove user and content.' });
  } finally {
    client.release();
  }
});

module.exports = router;
