const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const profileRes = await db.query('SELECT * FROM firm_profiles WHERE user_id = $1', [req.user.id]);
  const banksRes = await db.query('SELECT * FROM bank_accounts WHERE user_id = $1 ORDER BY created_at ASC', [req.user.id]);
  res.json({ profile: profileRes.rows[0] || null, bank_accounts: banksRes.rows });
});

router.put('/', async (req, res) => {
  const {
    firm_name, signatory_name, signatory_designation, address, state_code,
    email, phone, gstin, logo_base64, signature_base64, invoice_prefix, reimb_prefix
  } = req.body;

  const { rows } = await db.query(
    `INSERT INTO firm_profiles (
       user_id, firm_name, signatory_name, signatory_designation, address, state_code,
       email, phone, gstin, logo_base64, signature_base64, invoice_prefix, reimb_prefix, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       firm_name = EXCLUDED.firm_name,
       signatory_name = EXCLUDED.signatory_name,
       signatory_designation = EXCLUDED.signatory_designation,
       address = EXCLUDED.address,
       state_code = EXCLUDED.state_code,
       email = EXCLUDED.email,
       phone = EXCLUDED.phone,
       gstin = EXCLUDED.gstin,
       logo_base64 = COALESCE(EXCLUDED.logo_base64, firm_profiles.logo_base64),
       signature_base64 = COALESCE(EXCLUDED.signature_base64, firm_profiles.signature_base64),
       invoice_prefix = EXCLUDED.invoice_prefix,
       reimb_prefix = EXCLUDED.reimb_prefix,
       updated_at = NOW()
     RETURNING *`,
    [
      req.user.id, firm_name, signatory_name, signatory_designation || 'Proprietor / A.R.',
      address, state_code, email, phone, gstin, logo_base64 || null, signature_base64 || null,
      invoice_prefix || 'INV', reimb_prefix || 'REIM'
    ]
  );
  res.json(rows[0]);
});

router.post('/banks', async (req, res) => {
  const { account_purpose, account_name, account_type, bank_name, account_number, ifsc_code, branch, is_default } = req.body;
  if (is_default) {
    await db.query(
      'UPDATE bank_accounts SET is_default = FALSE WHERE user_id = $1 AND account_purpose = $2',
      [req.user.id, account_purpose]
    );
  }
  const { rows } = await db.query(
    `INSERT INTO bank_accounts (user_id, account_purpose, account_name, account_type, bank_name, account_number, ifsc_code, branch, is_default)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [req.user.id, account_purpose, account_name, account_type || 'Current', bank_name, account_number, ifsc_code, branch, !!is_default]
  );
  res.status(201).json(rows[0]);
});

router.delete('/banks/:id', async (req, res) => {
  await db.query('DELETE FROM bank_accounts WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  res.json({ deleted: true });
});

module.exports = router;
