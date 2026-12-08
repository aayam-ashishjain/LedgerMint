const jwt = require('jsonwebtoken');
const db = require('../db');

const FREE_CLIENT_LIMIT = 10;
const FREE_QUARTERLY_BILL_LIMIT = 30;

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await db.query(
      'SELECT id, email, role, plan FROM users WHERE id = $1',
      [decoded.userId]
    );
    if (!rows.length) {
      return res.status(401).json({ error: 'User not found' });
    }
    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

async function checkClientQuota(req, res, next) {
  if (req.user.plan === 'PAID' || req.user.role === 'ADMIN') return next();
  const incomingCount = Array.isArray(req.body.clients) ? req.body.clients.length : 1;
  const { rows } = await db.query(
    'SELECT COUNT(*)::int AS count FROM clients WHERE user_id = $1',
    [req.user.id]
  );
  if (rows[0].count + incomingCount > FREE_CLIENT_LIMIT) {
    return res.status(403).json({
      error: `Free plan limit reached (${FREE_CLIENT_LIMIT} clients max). Upgrade to LedgerMint Pro for unlimited clients.`,
      code: 'QUOTA_CLIENTS_EXCEEDED'
    });
  }
  next();
}

async function checkBillQuota(req, res, next) {
  if (req.user.plan === 'PAID' || req.user.role === 'ADMIN') return next();
  const incomingCount = Array.isArray(req.body.entries) ? req.body.entries.length : 1;
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS count FROM bills
     WHERE user_id = $1 AND bill_date >= date_trunc('quarter', CURRENT_DATE)`,
    [req.user.id]
  );
  if (rows[0].count + incomingCount > FREE_QUARTERLY_BILL_LIMIT) {
    return res.status(403).json({
      error: `Free plan limit reached (${FREE_QUARTERLY_BILL_LIMIT} bills/quarter). Upgrade to LedgerMint Pro for unlimited billing.`,
      code: 'QUOTA_BILLS_EXCEEDED'
    });
  }
  next();
}

module.exports = {
  authenticate,
  requireAdmin,
  checkClientQuota,
  checkBillQuota,
  FREE_CLIENT_LIMIT,
  FREE_QUARTERLY_BILL_LIMIT
};
