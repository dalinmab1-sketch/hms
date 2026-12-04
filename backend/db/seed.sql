-- Branches
INSERT INTO branches (id, name, address, phone) VALUES
  ('brn_pp_main', 'Phnom Penh Main Hospital', 'Preah Monivong Blvd, Phnom Penh', '+855 23 888 100'),
  ('brn_sr_01', 'Siem Reap Branch Clinic', 'Sivutha Blvd, Siem Reap', '+855 63 888 200')
ON CONFLICT (id) DO NOTHING;

-- Users (Password for all demo accounts: Hms@2026)
INSERT INTO users (id, branch_id, username, email, password_hash, full_name, role_code, department) VALUES
  ('usr_mgr_01', 'brn_pp_main', 'manager', 'manager@hms.kh', 'SEED:Hms@2026', 'Mab Dalin (Owner)', 'MGR', 'Executive'),
  ('usr_adm_01', 'brn_pp_main', 'admin', 'admin@hms.kh', 'SEED:Hms@2026', 'Sroem Sa Em (Admin)', 'ADM', 'IT & Systems'),
  ('usr_doc_01', 'brn_pp_main', 'dr.sophea', 'sophea@hms.kh', 'SEED:Hms@2026', 'Dr. Chan Sophea', 'DOC', 'Internal Medicine'),
  ('usr_doc_02', 'brn_pp_main', 'dr.vannak', 'vannak@hms.kh', 'SEED:Hms@2026', 'Dr. Kem Vannak', 'DOC', 'Surgery'),
  ('usr_nur_01', 'brn_pp_main', 'nurse.lina', 'lina@hms.kh', 'SEED:Hms@2026', 'Nurse Sok Lina', 'NUR', 'Inpatient Ward'),
  ('usr_rec_01', 'brn_pp_main', 'reception', 'reception@hms.kh', 'SEED:Hms@2026', 'Pich Sreypov', 'REC', 'Front Desk'),
  ('usr_pha_01', 'brn_pp_main', 'pharmacist', 'pharmacy@hms.kh', 'SEED:Hms@2026', 'Ly Borey', 'PHA', 'Pharmacy'),
  ('usr_lab_01', 'brn_pp_main', 'labtech', 'lab@hms.kh', 'SEED:Hms@2026', 'Nhem Piseth', 'LAB', 'Laboratory'),
  ('usr_csh_01', 'brn_pp_main', 'cashier', 'cashier@hms.kh', 'SEED:Hms@2026', 'Kheng Maly', 'CSH', 'Billing'),
  ('usr_acc_01', 'brn_pp_main', 'accountant', 'finance@hms.kh', 'SEED:Hms@2026', 'Chea Rithy', 'ACC', 'Finance')
ON CONFLICT (id) DO NOTHING;

-- Patients
INSERT INTO patients (id, patient_no, branch_id, full_name, sex, date_of_birth, phone, address, national_id, category, allergies, emergency_contact) VALUES
  ('pat_8f3a21', 'P-000123', 'brn_pp_main', 'Sok Dara', 'male', '1988-04-12', '+855 12 345 678', 'Tuol Kork, Phnom Penh', '010123456', 'insured', '["Penicillin"]'::jsonb, '{"name":"Sok Srey","phone":"+855 12 111 222"}'::jsonb),
  ('pat_8f3a22', 'P-000124', 'brn_pp_main', 'Chann Bopha', 'female', '1994-09-20', '+855 17 654 321', 'BKK1, Phnom Penh', '010654321', 'self_pay', '[]'::jsonb, '{"name":"Chann Vuthy","phone":"+855 17 222 333"}'::jsonb),
  ('pat_8f3a23', 'P-000125', 'brn_pp_main', 'Lim Visal', 'male', '1976-11-05', '+855 92 888 777', 'Sen Sok, Phnom Penh', '010998877', 'insured', '["Aspirin","Sulfa"]'::jsonb, '{"name":"Lim Sreyleak","phone":"+855 92 111 444"}'::jsonb),
  ('pat_8f3a24', 'P-000126', 'brn_pp_main', 'Keo Rachana', 'female', '2001-02-14', '+855 89 445 566', 'Chroy Changvar, Phnom Penh', '010334455', 'self_pay', '[]'::jsonb, '{"name":"Keo Samnang","phone":"+855 89 112 233"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Lab Tests Catalogue
INSERT INTO lab_tests (id, code, name, sample_type, unit, ref_min, ref_max, price) VALUES
  ('lt_cbc', 'CBC', 'Complete Blood Count', 'Whole Blood', '10^9/L', 4.5, 11.0, 12.00),
  ('lt_glucose', 'GLU', 'Fasting Blood Glucose', 'Serum', 'mmol/L', 3.9, 6.1, 8.00),
  ('lt_lipid', 'LIP', 'Lipid Profile', 'Serum', 'mg/dL', 100.0, 200.0, 18.00),
  ('lt_crp', 'CRP', 'C-Reactive Protein', 'Serum', 'mg/L', 0.0, 5.0, 15.00),
  ('lt_liver', 'LFT', 'Liver Function Panel (ALT)', 'Serum', 'U/L', 7.0, 56.0, 22.00)
ON CONFLICT (id) DO NOTHING;

-- Medicines & FEFO Batches (includes near-expiry and expired batches to verify FEFO rules)
INSERT INTO medicines (id, branch_id, name, generic_name, form, strength, unit, category, selling_price, reorder_level) VALUES
  ('med_55', 'brn_pp_main', 'Amoxil 500', 'Amoxicillin', 'Capsule', '500 mg', 'strip', 'Antibiotic', 0.40, 100),
  ('med_56', 'brn_pp_main', 'Panadol Extra', 'Paracetamol', 'Tablet', '500 mg', 'tablet', 'Analgesic', 0.25, 150),
  ('med_57', 'brn_pp_main', 'Glucophage', 'Metformin', 'Tablet', '850 mg', 'tablet', 'Antidiabetic', 0.60, 80),
  ('med_58', 'brn_pp_main', 'Lipitor', 'Atorvastatin', 'Tablet', '20 mg', 'tablet', 'Cardiovascular', 1.20, 60),
  ('med_59', 'brn_pp_main', 'Augmentin', 'Amoxicillin/Clavulanate', 'Tablet', '625 mg', 'tablet', 'Antibiotic', 1.50, 50)
ON CONFLICT (id) DO NOTHING;

INSERT INTO stock_batches (id, medicine_id, batch_no, supplier, expiry_date, quantity, cost_price) VALUES
  ('bat_219', 'med_55', 'AMX-OLD-01', 'DKSH Cambodia', '2026-11-15', 20, 0.20),
  ('bat_220', 'med_55', 'AMX-2027-A', 'DKSH Cambodia', '2027-01-15', 140, 0.22),
  ('bat_221', 'med_55', 'AMX-2027-B', 'Zuellig Pharma', '2027-09-30', 350, 0.21),
  ('bat_222', 'med_56', 'PAR-2027-A', 'Dynamic Pharma', '2027-05-20', 420, 0.10),
  ('bat_223', 'med_57', 'MET-2027-A', 'DKSH Cambodia', '2026-12-28', 45, 0.30),
  ('bat_224', 'med_58', 'ATV-2027-C', 'Zuellig Pharma', '2027-08-15', 32, 0.65),
  ('bat_225', 'med_59', 'AUG-2027-A', 'DKSH Cambodia', '2027-03-10', 110, 0.85)
ON CONFLICT (id) DO NOTHING;

-- Operating Rooms
INSERT INTO operating_rooms (id, branch_id, name, status) VALUES
  ('or_01', 'brn_pp_main', 'OR-1 (General & Laparoscopic)', 'available'),
  ('or_02', 'brn_pp_main', 'OR-2 (Orthopedic & Trauma)', 'available'),
  ('or_03', 'brn_pp_main', 'OR-3 (Cardiac & Emergency)', 'available')
ON CONFLICT (id) DO NOTHING;

-- Rooms & Beds
INSERT INTO rooms (id, branch_id, room_no, ward_type, floor, daily_rate) VALUES
  ('rm_101', 'brn_pp_main', '101', 'general', 1, 45.00),
  ('rm_102', 'brn_pp_main', '102', 'general', 1, 45.00),
  ('rm_201', 'brn_pp_main', '201', 'private', 2, 120.00),
  ('rm_202', 'brn_pp_main', '202', 'private', 2, 120.00),
  ('rm_203', 'brn_pp_main', '203', 'private', 2, 135.00),
  ('rm_301', 'brn_pp_main', '301-ICU', 'icu', 3, 280.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO beds (id, room_id, bed_code, status) VALUES
  ('bed_101_A', 'rm_101', '101-A', 'available'),
  ('bed_101_B', 'rm_101', '101-B', 'occupied'),
  ('bed_102_A', 'rm_102', '102-A', 'available'),
  ('bed_102_B', 'rm_102', '102-B', 'available'),
  ('bed_201_A', 'rm_201', '201-A', 'occupied'),
  ('bed_202_A', 'rm_202', '202-A', 'available'),
  ('bed_203_A', 'rm_203', '203-A', 'available'),
  ('bed_301_A', 'rm_301', 'ICU-01', 'occupied'),
  ('bed_301_B', 'rm_301', 'ICU-02', 'available')
ON CONFLICT (id) DO NOTHING;

-- Active Admissions
INSERT INTO admissions (id, branch_id, patient_id, bed_id, doctor_id, reason, daily_rate, status, admitted_at) VALUES
  ('adm_9001', 'brn_pp_main', 'pat_8f3a21', 'bed_201_A', 'usr_doc_02', 'Post-operative recovery', 120.00, 'admitted', NOW() - INTERVAL '3 days'),
  ('adm_9002', 'brn_pp_main', 'pat_8f3a23', 'bed_301_A', 'usr_doc_01', 'Acute cardiac monitoring', 280.00, 'admitted', NOW() - INTERVAL '2 days'),
  ('adm_9003', 'brn_pp_main', 'pat_8f3a22', 'bed_101_B', 'usr_doc_01', 'Dengue fever observation', 45.00, 'admitted', NOW() - INTERVAL '1 day')
ON CONFLICT (id) DO NOTHING;

-- Insurance Providers
INSERT INTO insurance_providers (id, name, plan_name, coverage_percent) VALUES
  ('ins_forte', 'Forte Insurance Cambodia', 'Corporate Gold 80%', 80.00),
  ('ins_nssf', 'NSSF Health Scheme', 'Standard Public Coverage', 70.00),
  ('ins_aia', 'AIA Cambodia', 'Premier Inpatient Plan', 85.00)
ON CONFLICT (id) DO NOTHING;

-- Financial Periods
INSERT INTO financial_periods (id, year_month, status) VALUES
  ('fp_2026_11', '2026-11', 'closed'),
  ('fp_2026_12', '2026-12', 'open')
ON CONFLICT (id) DO NOTHING;

-- Baseline Monthly Revenue Invoices ($52,000 total matching Section 2.2)
INSERT INTO invoices (id, branch_id, patient_id, status, subtotal, total, insurance_portion, patient_portion, paid, balance, created_at) VALUES
  ('inv_20480', 'brn_pp_main', 'pat_8f3a21', 'paid', 19000.00, 19000.00, 12000.00, 7000.00, 19000.00, 0.00, NOW() - INTERVAL '2 days'),
  ('inv_20481', 'brn_pp_main', 'pat_8f3a23', 'paid', 20500.00, 20500.00, 4500.00, 16000.00, 20500.00, 0.00, NOW() - INTERVAL '1 day'),
  ('inv_20482', 'brn_pp_main', 'pat_8f3a22', 'partially_paid', 12500.00, 12500.00, 0.00, 12500.00, 9500.00, 3000.00, NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO invoice_items (id, invoice_id, description, revenue_category, quantity, unit_price, amount) VALUES
  ('ii_01', 'inv_20480', 'Specialist Consultations (OPD Batch)', 'consultation', 1, 4000.00, 4000.00),
  ('ii_02', 'inv_20480', 'Laparoscopic Surgery Package', 'surgery', 1, 15000.00, 15000.00),
  ('ii_03', 'inv_20481', 'Inpatient Room & Insurance Coverage', 'room_insurance', 1, 16500.00, 16500.00),
  ('ii_04', 'inv_20481', 'Pharmacy Dispensing & Medicines', 'medicine', 1, 4000.00, 4000.00),
  ('ii_05', 'inv_20482', 'Pharmacy Direct & Prescription Sales', 'medicine', 1, 7000.00, 7000.00),
  ('ii_06', 'inv_20482', 'Clinical Laboratory Diagnostics', 'laboratory', 1, 5500.00, 5500.00)
ON CONFLICT (id) DO NOTHING;

-- Insurance Claim Sample
INSERT INTO insurance_claims (id, invoice_id, provider_id, patient_id, amount, status) VALUES
  ('clm_5001', 'inv_20480', 'ins_forte', 'pat_8f3a21', 12000.00, 'approved'),
  ('clm_5002', 'inv_20481', 'ins_nssf', 'pat_8f3a23', 4500.00, 'submitted')
ON CONFLICT (id) DO NOTHING;

-- Baseline Monthly Expenses ($35,000 total matching Section 2.2)
INSERT INTO expenses (id, branch_id, category, description, amount, expense_date, recurring, status, created_by, approved_by) VALUES
  ('exp_01', 'brn_pp_main', 'salaries', 'Doctors, Nurses & Staff Monthly Salaries', 18000.00, CURRENT_DATE, 'monthly', 'approved', 'usr_acc_01', 'usr_mgr_01'),
  ('exp_02', 'brn_pp_main', 'medicine_equipment', 'Pharmaceutical Stock & Medical Consumables', 10000.00, CURRENT_DATE, 'monthly', 'approved', 'usr_acc_01', 'usr_mgr_01'),
  ('exp_03', 'brn_pp_main', 'utilities', 'Electricity & Water Utilities', 2500.00, CURRENT_DATE, 'monthly', 'approved', 'usr_acc_01', 'usr_mgr_01'),
  ('exp_04', 'brn_pp_main', 'building', 'Facility & Building Maintenance', 2000.00, CURRENT_DATE, 'monthly', 'approved', 'usr_acc_01', 'usr_mgr_01'),
  ('exp_05', 'brn_pp_main', 'technology', 'HMS Cloud Server & IT Infrastructure', 2500.00, CURRENT_DATE, 'monthly', 'approved', 'usr_acc_01', 'usr_mgr_01')
ON CONFLICT (id) DO NOTHING;

-- Sample Appointments, Lab Order & Surgery
INSERT INTO appointments (id, branch_id, patient_id, doctor_id, start_at, duration_minutes, status, queue_no, reason) VALUES
  ('apt_1001', 'brn_pp_main', 'pat_8f3a21', 'usr_doc_01', NOW() + INTERVAL '2 hours', 20, 'checked_in', 1, 'Post-op follow-up & blood pressure check'),
  ('apt_1002', 'brn_pp_main', 'pat_8f3a24', 'usr_doc_01', NOW() + INTERVAL '3 hours', 20, 'booked', NULL, 'Persistent fever and fatigue')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lab_orders (id, branch_id, patient_id, doctor_id, priority, status, tests, results, total_price) VALUES
  ('lab_3001', 'brn_pp_main', 'pat_8f3a21', 'usr_doc_01', 'urgent', 'resulted', '["lt_cbc","lt_glucose"]'::jsonb, '[{"test_id":"lt_glucose","value":"7.8","unit":"mmol/L","flag":"high"}]'::jsonb, 20.00),
  ('lab_3002', 'brn_pp_main', 'pat_8f3a24', 'usr_doc_01', 'routine', 'ordered', '["lt_cbc","lt_crp"]'::jsonb, '[]'::jsonb, 27.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO surgeries (id, branch_id, patient_id, surgeon_id, operating_room_id, procedure_name, scheduled_start, scheduled_end, fee, status) VALUES
  ('sur_4001', 'brn_pp_main', 'pat_8f3a23', 'usr_doc_02', 'or_01', 'Laparoscopic Cholecystectomy', NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day 2 hours', 1850.00, 'scheduled')
ON CONFLICT (id) DO NOTHING;
