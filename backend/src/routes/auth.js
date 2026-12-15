const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const db = require('../db');
const { authenticate, DEFAULT_ADMIN_EMAIL } = require('../middleware/auth');

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Register with Email + Password
router.post('/register', async (req, res) => {
  try {
    const { email, password, firm_name } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Valid email and password (min 6 chars) required.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const isAdmin = normalizedEmail === DEFAULT_ADMIN_EMAIL;
    const role = isAdmin ? 'ADMIN' : 'USER';
    const plan = isAdmin ? 'PAID' : 'FREE';
    const status = isAdmin ? 'APPROVED' : 'PENDING';
    const hash = await bcrypt.hash(password, 10);

    const approvedAt = status === 'APPROVED' ? new Date() : null;
    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, role, plan, status, approved_at, last_login_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING id, email, role, plan, status`,
      [normalizedEmail, hash, role, plan, status, approvedAt]
    );
    const user = rows[0];

    await db.query(
      `INSERT INTO firm_profiles (user_id, firm_name, email)
       VALUES ($1, $2, $3) ON CONFLICT (user_id) DO NOTHING`,
      [user.id, firm_name || 'My Practice', normalizedEmail]
    );

    if (user.status !== 'APPROVED') {
      return res.status(201).json({
        pending: true,
        message: 'Registration received! Your firm setup is awaiting Admin approval.',
        user
      });
    }

    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

// Login with Email + Password
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = (email || '').trim().toLowerCase();
    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [normalizedEmail]);
    if (!rows.length || !rows[0].password_hash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const valid = await bcrypt.compare(password, rows[0].password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Auto-elevate configured admin email if needed
    let row = rows[0];
    if (normalizedEmail === DEFAULT_ADMIN_EMAIL && (row.role !== 'ADMIN' || row.status !== 'APPROVED')) {
      const updated = await db.query(
        `UPDATE users SET role = 'ADMIN', plan = 'PAID', status = 'APPROVED', approved_at = NOW()
         WHERE id = $1 RETURNING *`,
        [row.id]
      );
      row = updated.rows[0];
    }

    if (row.role !== 'ADMIN' && row.status === 'PENDING') {
      return res.status(403).json({ error: 'Your firm setup is pending Admin approval. Please contact +91 9315364374.' });
    }
    if (row.role !== 'ADMIN' && row.status === 'SUSPENDED') {
      return res.status(403).json({ error: 'Your account has been suspended by Admin.' });
    }

    await db.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [row.id]);
    const user = { id: row.id, email: row.email, role: row.role, plan: row.plan, status: row.status };
    res.json({ token: signToken(user), user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

// Google OAuth Login / Auto-Register
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ error: 'Google credential missing.' });

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    const isAdmin = email === DEFAULT_ADMIN_EMAIL;

    let { rows } = await db.query('SELECT id, email, role, plan, status FROM users WHERE email = $1', [email]);
    let user;
    if (!rows.length) {
      const role = isAdmin ? 'ADMIN' : 'USER';
      const plan = isAdmin ? 'PAID' : 'FREE';
      const status = isAdmin ? 'APPROVED' : 'PENDING';
      const approvedAt = status === 'APPROVED' ? new Date() : null;
      const inserted = await db.query(
        `INSERT INTO users (email, google_id, role, plan, status, approved_at, last_login_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING id, email, role, plan, status`,
        [email, googleId, role, plan, status, approvedAt]
      );
      user = inserted.rows[0];
      await db.query(
        `INSERT INTO firm_profiles (user_id, firm_name, signatory_name, email)
         VALUES ($1, $2, $3, $4) ON CONFLICT (user_id) DO NOTHING`,
        [user.id, `${payload.name || 'My'} & Associates`, payload.name || '', email]
      );
    } else {
      user = rows[0];
      if (isAdmin && (user.role !== 'ADMIN' || user.status !== 'APPROVED')) {
        const up = await db.query(
          `UPDATE users SET google_id = COALESCE(google_id, $1), role = 'ADMIN', plan = 'PAID', status = 'APPROVED', approved_at = NOW(), last_login_at = NOW()
           WHERE id = $2 RETURNING id, email, role, plan, status`,
          [googleId, user.id]
        );
        user = up.rows[0];
      } else {
        await db.query('UPDATE users SET google_id = COALESCE(google_id, $1), last_login_at = NOW() WHERE id = $2', [googleId, user.id]);
      }
    }

    if (user.role !== 'ADMIN' && user.status === 'PENDING') {
      return res.status(403).json({ error: 'Account created! Your firm setup is pending Admin approval.' });
    }
    if (user.role !== 'ADMIN' && user.status === 'SUSPENDED') {
      return res.status(403).json({ error: 'Your account has been suspended by Admin.' });
    }

    res.json({ token: signToken(user), user });
  } catch (err) {
    console.error('Google Auth Error:', err);
    res.status(401).json({ error: 'Google authentication failed.' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  const { rows } = await db.query('SELECT * FROM firm_profiles WHERE user_id = $1', [req.user.id]);
  res.json({ user: req.user, profile: rows[0] || null });
});

module.exports = router;
