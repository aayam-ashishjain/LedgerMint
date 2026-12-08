const express = require('express');
const db = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireAdmin);

router.get('/users', async (req, res) => {
  const { rows } = await db.query(
    `SELECT u.id, u.email, u.role, u.plan, u.plan_activated_at, u.created_at,
            fp.firm_name, fp.phone,
            (SELECT COUNT(*)::int FROM clients c WHERE c.user_id = u.id) AS client_count,
            (SELECT COUNT(*)::int FROM bills b WHERE b.user_id = u.id AND b.bill_date >= date_trunc('quarter', CURRENT_DATE)) AS quarter_bills
     FROM users u
     LEFT JOIN firm_profiles fp ON fp.user_id = u.id
     ORDER BY u.created_at DESC`
  );
  res.json(rows);
});

router.patch('/users/:id/plan', async (req, res) => {
  const { plan } = req.body;
  if (!['FREE', 'PAID'].includes(plan)) {
    return res.status(400).json({ error: 'Plan must be FREE or PAID.' });
  }
  const { rows } = await db.query(
    `UPDATE users
     SET plan = $1, plan_activated_at = CASE WHEN $1 = 'PAID' THEN NOW() ELSE NULL END
     WHERE id = $2
     RETURNING id, email, plan, plan_activated_at`,
    [plan, req.params.id]
  );
  res.json(rows[0]);
});

module.exports = router;
