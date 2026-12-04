-- HMS PostgreSQL Schema v1.1 (Full 12 Modules + Consultations Auto-Billing + Customer Portal)

CREATE TABLE IF NOT EXISTS branches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role_code TEXT NOT NULL CHECK (role_code IN ('ADM','MGR','DOC','NUR','REC','PHA','LAB','CSH','ACC')),
  department TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  failed_logins INT DEFAULT 0,
  is_locked BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  patient_no TEXT UNIQUE NOT NULL,
  branch_id TEXT REFERENCES branches(id),
  full_name TEXT NOT NULL,
  sex TEXT NOT NULL CHECK (sex IN ('male','female','other')),
  date_of_birth DATE NOT NULL,
  phone TEXT NOT NULL,
  address TEXT,
  national_id TEXT,
  category TEXT DEFAULT 'self_pay' CHECK (category IN ('self_pay','insured','other')),
  allergies JSONB DEFAULT '[]'::jsonb,
  chronic_conditions JSONB DEFAULT '[]'::jsonb,
  emergency_contact JSONB DEFAULT '{}'::jsonb,
  portal_password_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  doctor_id TEXT NOT NULL REFERENCES users(id),
  start_at TIMESTAMPTZ NOT NULL,
  duration_minutes INT DEFAULT 20,
  status TEXT DEFAULT 'booked' CHECK (status IN ('booked','checked_in','completed','cancelled','no_show')),
  queue_no INT,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  doctor_id TEXT NOT NULL REFERENCES users(id),
  appointment_id TEXT REFERENCES appointments(id),
  visit_type TEXT DEFAULT 'OPD' CHECK (visit_type IN ('OPD','IPD')),
  chief_complaint TEXT,
  vitals JSONB DEFAULT '{}'::jsonb,
  examination TEXT,
  diagnosis TEXT,
  diagnoses JSONB DEFAULT '[]'::jsonb,
  treatment_plan TEXT,
  consultation_fee NUMERIC(12,2) DEFAULT 10.00,
  status TEXT DEFAULT 'open' CHECK (status IN ('open','closed')),
  is_billed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS lab_tests (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  sample_type TEXT NOT NULL,
  unit TEXT,
  ref_min NUMERIC(10,3),
  ref_max NUMERIC(10,3),
  price NUMERIC(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS lab_orders (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  visit_id TEXT REFERENCES visits(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  doctor_id TEXT REFERENCES users(id),
  priority TEXT DEFAULT 'routine' CHECK (priority IN ('routine','urgent')),
  status TEXT DEFAULT 'ordered' CHECK (status IN ('ordered','collected','in_progress','resulted','verified')),
  tests JSONB NOT NULL,
  results JSONB DEFAULT '[]'::jsonb,
  total_price NUMERIC(12,2) DEFAULT 0.00,
  verified_by TEXT REFERENCES users(id),
  is_billed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medicines (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  name TEXT NOT NULL,
  generic_name TEXT NOT NULL,
  form TEXT NOT NULL,
  strength TEXT NOT NULL,
  unit TEXT NOT NULL,
  category TEXT,
  selling_price NUMERIC(12,2) NOT NULL,
  reorder_level INT DEFAULT 50,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS stock_batches (
  id TEXT PRIMARY KEY,
  medicine_id TEXT NOT NULL REFERENCES medicines(id),
  batch_no TEXT NOT NULL,
  supplier TEXT,
  expiry_date DATE NOT NULL,
  quantity INT NOT NULL CHECK (quantity >= 0),
  cost_price NUMERIC(12,2) NOT NULL,
  received_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prescriptions (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  visit_id TEXT REFERENCES visits(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  doctor_id TEXT NOT NULL REFERENCES users(id),
  items JSONB NOT NULL,
  notes TEXT DEFAULT '',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','dispensed','cancelled')),
  dispensed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pharmacy_dispenses (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  prescription_id TEXT REFERENCES prescriptions(id),
  visit_id TEXT REFERENCES visits(id),
  patient_id TEXT REFERENCES patients(id),
  pharmacist_id TEXT REFERENCES users(id),
  items JSONB NOT NULL,
  total_amount NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS operating_rooms (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  name TEXT NOT NULL,
  status TEXT DEFAULT 'available'
);

CREATE TABLE IF NOT EXISTS surgeries (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  surgeon_id TEXT NOT NULL REFERENCES users(id),
  operating_room_id TEXT NOT NULL REFERENCES operating_rooms(id),
  procedure_name TEXT NOT NULL,
  scheduled_start TIMESTAMPTZ NOT NULL,
  scheduled_end TIMESTAMPTZ NOT NULL,
  fee NUMERIC(12,2) NOT NULL,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled','in_progress','completed','cancelled')),
  notes TEXT,
  outcome TEXT,
  is_billed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  room_no TEXT NOT NULL,
  ward_type TEXT NOT NULL CHECK (ward_type IN ('general','private','icu')),
  floor INT DEFAULT 1,
  daily_rate NUMERIC(12,2) NOT NULL,
  housekeeping_status TEXT DEFAULT 'clean'
);

CREATE TABLE IF NOT EXISTS beds (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES rooms(id),
  bed_code TEXT NOT NULL,
  status TEXT DEFAULT 'available' CHECK (status IN ('available','reserved','occupied','maintenance'))
);

CREATE TABLE IF NOT EXISTS admissions (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  bed_id TEXT NOT NULL REFERENCES beds(id),
  doctor_id TEXT NOT NULL REFERENCES users(id),
  reason TEXT,
  daily_rate NUMERIC(12,2) NOT NULL,
  expected_days INT DEFAULT 1,
  booked_via TEXT DEFAULT 'staff',
  status TEXT DEFAULT 'admitted' CHECK (status IN ('reserved','admitted','transferred','discharged','cancelled')),
  admitted_at TIMESTAMPTZ DEFAULT NOW(),
  discharged_at TIMESTAMPTZ,
  discharge_summary TEXT,
  is_billed BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS insurance_providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  coverage_percent NUMERIC(5,2) NOT NULL DEFAULT 70.00
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  visit_id TEXT REFERENCES visits(id),
  admission_id TEXT REFERENCES admissions(id),
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','finalized','partially_paid','paid','void')),
  subtotal NUMERIC(12,2) DEFAULT 0.00,
  discount NUMERIC(12,2) DEFAULT 0.00,
  total NUMERIC(12,2) DEFAULT 0.00,
  insurance_portion NUMERIC(12,2) DEFAULT 0.00,
  patient_portion NUMERIC(12,2) DEFAULT 0.00,
  paid NUMERIC(12,2) DEFAULT 0.00,
  balance NUMERIC(12,2) DEFAULT 0.00,
  currency TEXT DEFAULT 'USD',
  void_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  revenue_category TEXT NOT NULL CHECK (revenue_category IN ('consultation','medicine','laboratory','surgery','room_insurance')),
  quantity INT DEFAULT 1,
  unit_price NUMERIC(12,2) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id),
  method TEXT NOT NULL CHECK (method IN ('cash','card','bank_transfer','qr','wallet','insurance')),
  amount NUMERIC(12,2) NOT NULL,
  reference TEXT,
  status TEXT DEFAULT 'posted' CHECK (status IN ('posted','refunded')),
  cashier_id TEXT REFERENCES users(id),
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS insurance_claims (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id),
  provider_id TEXT NOT NULL REFERENCES insurance_providers(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  amount NUMERIC(12,2) NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected','paid')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_periods (
  id TEXT PRIMARY KEY,
  year_month TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open','closed')),
  closed_by TEXT REFERENCES users(id),
  closed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES branches(id),
  category TEXT NOT NULL CHECK (category IN ('salaries','medicine_equipment','utilities','building','technology')),
  description TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  expense_date DATE NOT NULL,
  recurring TEXT DEFAULT 'none' CHECK (recurring IN ('none','monthly','yearly')),
  status TEXT DEFAULT 'approved' CHECK (status IN ('pending','approved','rejected')),
  created_by TEXT REFERENCES users(id),
  approved_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
