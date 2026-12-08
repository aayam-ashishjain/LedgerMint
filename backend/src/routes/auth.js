const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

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
    const role = (process.env.ADMIN_EMAIL && normalizedEmail === process.env.ADMIN_EMAIL.toLowerCase())
      ? 'ADMIN' : 'USER';
    const plan = role === 'ADMIN' ? 'PAID' : 'FREE';
    const hash = await bcrypt.hash(password, 10);

    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, role, plan)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, role, plan`,
      [normalizedEmail, hash, role, plan]
    );
    const user = rows[0];

    await db.query(
      `INSERT INTO firm_profiles (user_id, firm_name, email)
       VALUES ($1, $2, $3) ON CONFLICT (user_id) DO NOTHING`,
      [user.id, firm_name || 'My Practice', normalizedEmail]
    );

    const token = signToken(user);
    res.status(201).json({ token, user });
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
    const user = { id: rows[0].id, email: rows[0].email, role: rows[0].role, plan: rows[0].plan };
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

    let { rows } = await db.query('SELECT id, email, role, plan FROM users WHERE email = $1', [email]);
    let user;
    if (!rows.length) {
      const role = (process.env.ADMIN_EMAIL && email === process.env.ADMIN_EMAIL.toLowerCase())
        ? 'ADMIN' : 'USER';
      const plan = role === 'ADMIN' ? 'PAID' : 'FREE';
      const inserted = await db.query(
        `INSERT INTO users (email, google_id, role, plan)
         VALUES ($1, $2, $3, $4) RETURNING id, email, role, plan`,
        [email, googleId, role, plan]
      );
      user = inserted.rows[0];
      await db.query(
        `INSERT INTO firm_profiles (user_id, firm_name, signatory_name, email)
         VALUES ($1, $2, $3, $4) ON CONFLICT (user_id) DO NOTHING`,
        [user.id, `${payload.name || 'My'} & Associates`, payload.name || '', email]
      );
    } else {
      user = rows[0];
      await db.query('UPDATE users SET google_id = COALESCE(google_id, $1) WHERE id = $2', [googleId, user.id]);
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
