const express = require('express');
const db = require('../db');
const { authenticate, FREE_CLIENT_LIMIT, FREE_QUARTERLY_BILL_LIMIT } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/kpis', async (req, res) => {
  const userId = req.user.id;

  const [totalsRes, monthlyRes, clientCountRes, quarterBillsRes] = await Promise.all([
    db.query(
      `SELECT
         COALESCE(SUM(total_amount), 0)::numeric(12,2) AS total_billed,
         COALESCE(SUM(amount_paid), 0)::numeric(12,2) AS total_collected,
         COALESCE(SUM(total_amount - amount_paid), 0)::numeric(12,2) AS total_outstanding,
         COALESCE(SUM(CASE WHEN bill_type = 'INVOICE' THEN total_amount ELSE 0 END), 0)::numeric(12,2) AS total_invoices,
         COALESCE(SUM(CASE WHEN bill_type = 'REIMBURSEMENT' THEN total_amount ELSE 0 END), 0)::numeric(12,2) AS total_reimbursements,
         COUNT(*)::int AS total_bills
       FROM bills WHERE user_id = $1`,
      [userId]
    ),
    db.query(
      `SELECT to_char(date_trunc('month', bill_date), 'Mon YY') AS month,
              COALESCE(SUM(total_amount), 0)::numeric(12,2) AS billed,
              COALESCE(SUM(amount_paid), 0)::numeric(12,2) AS collected
       FROM bills
       WHERE user_id = $1 AND bill_date >= CURRENT_DATE - INTERVAL '6 months'
       GROUP BY date_trunc('month', bill_date)
       ORDER BY date_trunc('month', bill_date) ASC`,
      [userId]
    ),
    db.query('SELECT COUNT(*)::int AS count FROM clients WHERE user_id = $1', [userId]),
    db.query(
      `SELECT COUNT(*)::int AS count FROM bills
       WHERE user_id = $1 AND bill_date >= date_trunc('quarter', CURRENT_DATE)`,
      [userId]
    )
  ]);

  res.json({
    summary: totalsRes.rows[0],
    monthly_trend: monthlyRes.rows,
    quota: {
      plan: req.user.plan,
      clients_used: clientCountRes.rows[0].count,
      clients_limit: req.user.plan === 'PAID' ? null : FREE_CLIENT_LIMIT,
      quarter_bills_used: quarterBillsRes.rows[0].count,
      quarter_bills_limit: req.user.plan === 'PAID' ? null : FREE_QUARTERLY_BILL_LIMIT
    }
  });
});

module.exports = router;
