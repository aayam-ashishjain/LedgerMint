-- LedgerMint (Neon PostgreSQL Schema)
-- Run this script in your Neon SQL Editor

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users & Auth (Google OAuth + Email/Password + Plan Control)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT,
  google_id VARCHAR(255) UNIQUE,
  role VARCHAR(20) NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
  plan VARCHAR(20) NOT NULL DEFAULT 'FREE' CHECK (plan IN ('FREE', 'PAID')),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'SUSPENDED')),
  approved_at TIMESTAMPTZ,
  plan_activated_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Firm Profile (1-to-1 with User)
CREATE TABLE IF NOT EXISTS firm_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  firm_name VARCHAR(255) NOT NULL DEFAULT '',
  signatory_name VARCHAR(255) NOT NULL DEFAULT '',
  signatory_designation VARCHAR(100) DEFAULT 'Proprietor / A.R.',
  address TEXT NOT NULL DEFAULT '',
  state_code VARCHAR(50) NOT NULL DEFAULT '09-UTTAR PRADESH',
  email VARCHAR(255),
  phone VARCHAR(50),
  gstin VARCHAR(20),
  logo_base64 TEXT,
  signature_base64 TEXT,
  invoice_prefix VARCHAR(30) DEFAULT 'INV',
  reimb_prefix VARCHAR(30) DEFAULT 'REIM',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Multiple Bank Accounts (Professional Fees vs Reimbursement)
CREATE TABLE IF NOT EXISTS bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  account_purpose VARCHAR(30) NOT NULL CHECK (account_purpose IN ('PROFESSIONAL_FEES', 'REIMBURSEMENT')),
  account_name VARCHAR(255) NOT NULL,
  account_type VARCHAR(50) DEFAULT 'Current',
  bank_name VARCHAR(150) NOT NULL,
  account_number VARCHAR(50) NOT NULL,
  ifsc_code VARCHAR(20) NOT NULL,
  branch VARCHAR(150),
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Client Master (CSV Importable)
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  client_name VARCHAR(255) NOT NULL,
  address TEXT,
  state_code VARCHAR(50) DEFAULT '09-UTTAR PRADESH',
  gstin VARCHAR(20),
  email VARCHAR(255),
  phone VARCHAR(50),
  default_po_ref VARCHAR(100) DEFAULT 'Not Applicable',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Unified Challan & Service Master (CSV Importable)
CREATE TABLE IF NOT EXISTS item_masters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('CHALLAN', 'SERVICE')),
  name VARCHAR(255) NOT NULL,
  hsn_sac VARCHAR(20) DEFAULT '0',
  uom VARCHAR(20) DEFAULT 'NOS',
  default_rate NUMERIC(12,2) DEFAULT 0.00,
  gst_rate NUMERIC(5,2) DEFAULT 0.00,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Bills (Tax Invoices & Reimbursement Memos)
CREATE TABLE IF NOT EXISTS bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE RESTRICT,
  bank_account_id UUID REFERENCES bank_accounts(id) ON DELETE SET NULL,
  bill_type VARCHAR(20) NOT NULL CHECK (bill_type IN ('INVOICE', 'REIMBURSEMENT')),
  bill_number VARCHAR(100) NOT NULL,
  bill_date DATE NOT NULL DEFAULT CURRENT_DATE,
  po_reference VARCHAR(100) DEFAULT 'Not Applicable',
  place_of_supply VARCHAR(100),
  gst_type VARCHAR(20) DEFAULT 'CGST_SGST' CHECK (gst_type IN ('CGST_SGST', 'IGST', 'NONE')),
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  total_gst NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  amount_paid NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  status VARCHAR(20) NOT NULL DEFAULT 'UNPAID' CHECK (status IN ('UNPAID', 'PARTIAL', 'PAID')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, bill_number)
);

-- 7. Bill Line Items (Master Items + 'OTHER' Custom Narration)
CREATE TABLE IF NOT EXISTS bill_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID REFERENCES bills(id) ON DELETE CASCADE,
  source_type VARCHAR(20) NOT NULL CHECK (source_type IN ('CHALLAN', 'SERVICE', 'OTHER')),
  master_id UUID REFERENCES item_masters(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  hsn_sac VARCHAR(20) DEFAULT '0',
  qty NUMERIC(10,2) DEFAULT 1,
  uom VARCHAR(20) DEFAULT 'NOS',
  unit_rate NUMERIC(12,2) NOT NULL,
  gst_rate NUMERIC(5,2) DEFAULT 0.00,
  gst_amount NUMERIC(12,2) DEFAULT 0.00,
  line_total NUMERIC(12,2) NOT NULL
);

-- 8. Bank Statement Imports
CREATE TABLE IF NOT EXISTS bank_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  txn_date DATE NOT NULL,
  narration TEXT,
  reference_no VARCHAR(100),
  credit_amount NUMERIC(12,2) NOT NULL,
  unallocated_amount NUMERIC(12,2) NOT NULL,
  imported_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Payment Reconciliation Mapping (1 Bank Credit -> N Bills + TDS)
CREATE TABLE IF NOT EXISTS bill_reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_txn_id UUID REFERENCES bank_transactions(id) ON DELETE CASCADE,
  bill_id UUID REFERENCES bills(id) ON DELETE CASCADE,
  allocated_amount NUMERIC(12,2) NOT NULL,
  tds_deducted NUMERIC(12,2) DEFAULT 0.00,
  reconciled_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast multi-tenant queries
CREATE INDEX IF NOT EXISTS idx_clients_user ON clients(user_id);
CREATE INDEX IF NOT EXISTS idx_masters_user ON item_masters(user_id, item_type);
CREATE INDEX IF NOT EXISTS idx_bills_user_date ON bills(user_id, bill_date DESC);
CREATE INDEX IF NOT EXISTS idx_bank_txns_user ON bank_transactions(user_id, txn_date DESC);

-- GST State Codes Master (Indian GST Portal Standard)
CREATE TABLE IF NOT EXISTS gst_states (
  code VARCHAR(2) PRIMARY KEY,
  state_name VARCHAR(100) NOT NULL,
  label VARCHAR(110) GENERATED ALWAYS AS (code || '-' || state_name) STORED
);

INSERT INTO gst_states (code, state_name) VALUES
  ('01', 'JAMMU AND KASHMIR'),
  ('02', 'HIMACHAL PRADESH'),
  ('03', 'PUNJAB'),
  ('04', 'CHANDIGARH'),
  ('05', 'UTTARAKHAND'),
  ('06', 'HARYANA'),
  ('07', 'DELHI'),
  ('08', 'RAJASTHAN'),
  ('09', 'UTTAR PRADESH'),
  ('10', 'BIHAR'),
  ('11', 'SIKKIM'),
  ('12', 'ARUNACHAL PRADESH'),
  ('13', 'NAGALAND'),
  ('14', 'MANIPUR'),
  ('15', 'MIZORAM'),
  ('16', 'TRIPURA'),
  ('17', 'MEGHALAYA'),
  ('18', 'ASSAM'),
  ('19', 'WEST BENGAL'),
  ('20', 'JHARKHAND'),
  ('21', 'ODISHA'),
  ('22', 'CHHATTISGARH'),
  ('23', 'MADHYA PRADESH'),
  ('24', 'GUJARAT'),
  ('26', 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU'),
  ('27', 'MAHARASHTRA'),
  ('29', 'KARNATAKA'),
  ('30', 'GOA'),
  ('31', 'LAKSHADWEEP'),
  ('32', 'KERALA'),
  ('33', 'TAMIL NADU'),
  ('34', 'PUDUCHERRY'),
  ('35', 'ANDAMAN AND NICOBAR ISLANDS'),
  ('36', 'TELANGANA'),
  ('37', 'ANDHRA PRADESH'),
  ('38', 'LADAKH'),
  ('97', 'OTHER TERRITORY')
ON CONFLICT (code) DO NOTHING;
