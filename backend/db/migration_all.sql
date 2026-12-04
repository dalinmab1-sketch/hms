-- Safe Migration for Existing AWS PostgreSQL Database
ALTER TABLE patients ADD COLUMN IF NOT EXISTS portal_password_hash TEXT;

ALTER TABLE visits ADD COLUMN IF NOT EXISTS diagnoses JSONB DEFAULT '[]'::jsonb;
ALTER TABLE visits ADD COLUMN IF NOT EXISTS is_billed BOOLEAN DEFAULT FALSE;
ALTER TABLE visits ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE prescriptions ADD COLUMN IF NOT EXISTS branch_id TEXT REFERENCES branches(id);
ALTER TABLE prescriptions ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT '';
ALTER TABLE prescriptions ADD COLUMN IF NOT EXISTS dispensed_at TIMESTAMPTZ;

ALTER TABLE lab_orders ADD COLUMN IF NOT EXISTS is_billed BOOLEAN DEFAULT FALSE;
ALTER TABLE surgeries ADD COLUMN IF NOT EXISTS is_billed BOOLEAN DEFAULT FALSE;
ALTER TABLE admissions ADD COLUMN IF NOT EXISTS is_billed BOOLEAN DEFAULT FALSE;
ALTER TABLE admissions ADD COLUMN IF NOT EXISTS expected_days INT DEFAULT 1;
ALTER TABLE admissions ADD COLUMN IF NOT EXISTS booked_via TEXT DEFAULT 'staff';
ALTER TABLE pharmacy_dispenses ADD COLUMN IF NOT EXISTS visit_id TEXT REFERENCES visits(id);

-- Expand beds.status and admissions.status constraints to support online room reservations
ALTER TABLE beds DROP CONSTRAINT IF EXISTS beds_status_check;
ALTER TABLE beds ADD CONSTRAINT beds_status_check CHECK (status IN ('available','reserved','occupied','maintenance'));

ALTER TABLE admissions DROP CONSTRAINT IF EXISTS admissions_status_check;
ALTER TABLE admissions ADD CONSTRAINT admissions_status_check CHECK (status IN ('reserved','admitted','transferred','discharged','cancelled'));
