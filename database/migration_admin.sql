-- Run this in Neon SQL Editor if you already executed schema.sql earlier
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'APPROVED' CHECK (status IN ('PENDING', 'APPROVED', 'SUSPENDED')),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- Ensure new signups default to PENDING for Admin approval
ALTER TABLE users ALTER COLUMN status SET DEFAULT 'PENDING';

-- Promote admin.aayamdev@gmail.com if already registered
UPDATE users
SET role = 'ADMIN', plan = 'PAID', status = 'APPROVED', approved_at = NOW()
WHERE LOWER(email) = 'admin.aayamdev@gmail.com';
