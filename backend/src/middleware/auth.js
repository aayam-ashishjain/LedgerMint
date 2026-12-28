const jwt = require('jsonwebtoken');
const db = require('../db');

const FREE_CLIENT_LIMIT = 10;
const FREE_QUARTERLY_BILL_LIMIT = 30;
const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin.aayamdev@gmail.com').trim().toLowerCase();

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await db.query(
      'SELECT id, email, role, plan, status FROM users WHERE id = $1',
      [decoded.userId]
    );
    if (!rows.length) {
      return res.status(401).json({ error: 'User not found or access removed.' });
    }
    const user = rows[0];
    if (user.role !== 'ADMIN') {
      if (user.status === 'PENDING') {
        return res.status(403).json({ error: 'Your firm setup is pending Admin approval.', code: 'ACCOUNT_PENDING' });
      }
      if (user.status === 'SUSPENDED') {
        return res.status(403).json({ error: 'Your account has been suspended by Admin.', code: 'ACCOUNT_SUSPENDED' });
      }
    }
    req.user = user;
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
      error: `Free plan limit reached (${FREE_CLIENT_LIMIT} clients max). Contact Admin to upgrade to LedgerMint Pro.`,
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
      error: `Free plan limit reached (${FREE_QUARTERLY_BILL_LIMIT} bills/quarter). Contact Admin to upgrade to LedgerMint Pro.`,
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
  FREE_QUARTERLY_BILL_LIMIT,
  DEFAULT_ADMIN_EMAIL
};
