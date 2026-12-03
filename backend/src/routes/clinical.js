import express from 'express';
import { pool, genId, writeAudit } from '../db.js';
import { authenticate, authorize, sendError, sendOk } from '../middleware/auth.js';

const router = express.Router();

// --- PATIENTS ---
router.get('/patients', authenticate, authorize('ALL'), async (req, res) => {
  const q = (req.query.q || '').trim();
  const params = [];
  let sql = 'SELECT * FROM patients';
  if (q) {
    params.push(`%${q}%`);
    sql += ' WHERE full_name ILIKE $1 OR phone ILIKE $1 OR patient_no ILIKE $1 OR national_id ILIKE $1';
  }
  sql += ' ORDER BY created_at DESC LIMIT 100';
  const { rows } = await pool.query(sql, params);
  return sendOk(req, res, rows, 200, { total: rows.length });
});

router.post('/patients', authenticate, authorize('REC', 'NUR', 'DOC'), async (req, res) => {
  const { full_name, sex, date_of_birth, phone, address, national_id, category = 'self_pay', allergies = [], emergency_contact = {}, confirm_new = false } = req.body || {};
  if (!full_name || !sex || !date_of_birth || !phone) {
    return sendError(req, res, 422, 'validation_failed', 'full_name, sex, date_of_birth, and phone are required.');
  }
  if (!confirm_new) {
    const dup = await pool.query('SELECT id, patient_no, full_name, phone FROM patients WHERE phone = $1 OR (national_id IS NOT NULL AND national_id = $2)', [phone, national_id || '']);
    if (dup.rows.length > 0) {
      return sendError(req, res, 409, 'conflict', 'Possible duplicate patient detected. Resend with confirm_new: true to override.', dup.rows);
    }
  }
  const id = genId('pat');
  const countRes = await pool.query('SELECT COUNT(*)::int AS c FROM patients');
  const patient_no = `P-${String(countRes.rows[0].c + 123).padStart(6, '0')}`;
  const { rows } = await pool.query(
    `INSERT INTO patients (id, patient_no, branch_id, full_name, sex, date_of_birth, phone, address, national_id, category, allergies, emergency_contact)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [id, patient_no, req.branchId, full_name, sex, date_of_birth, phone, address || '', national_id || null, category, JSON.stringify(allergies), JSON.stringify(emergency_contact)]
  );
  await writeAudit(req.user.id, 'create_patient', 'patient', id, { patient_no, full_name });
  return sendOk(req, res, rows[0], 201);
});

// --- DOCTORS & APPOINTMENTS ---
router.get('/doctors', authenticate, authorize('ALL'), async (req, res) => {
  const { rows } = await pool.query("SELECT id, full_name, department FROM users WHERE role_code = 'DOC' AND is_active = TRUE");
  return sendOk(req, res, rows);
});

router.get('/appointments', authenticate, authorize('REC', 'DOC', 'NUR', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT a.*, p.full_name AS patient_name, p.patient_no, p.allergies, u.full_name AS doctor_name
    FROM appointments a
    JOIN patients p ON p.id = a.patient_id
    JOIN users u ON u.id = a.doctor_id
    ORDER BY a.start_at ASC
  `);
  return sendOk(req, res, rows);
});

router.post('/appointments', authenticate, authorize('REC', 'DOC'), async (req, res) => {
  const { patient_id, doctor_id, start_at, duration_minutes = 20, reason = '' } = req.body || {};
  if (!patient_id || !doctor_id || !start_at) {
    return sendError(req, res, 422, 'validation_failed', 'patient_id, doctor_id, and start_at are required.');
  }
  const conflict = await pool.query(
    `SELECT id FROM appointments WHERE doctor_id = $1 AND status IN ('booked','checked_in')
     AND start_at < ($2::timestamptz + ($3 || ' minutes')::interval)
     AND (start_at + (duration_minutes || ' minutes')::interval) > $2::timestamptz`,
    [doctor_id, start_at, duration_minutes]
  );
  if (conflict.rows.length > 0) {
    return sendError(req, res, 409, 'conflict', 'Doctor already has an appointment in this time slot.');
  }
  const id = genId('apt');
  const { rows } = await pool.query(
    `INSERT INTO appointments (id, branch_id, patient_id, doctor_id, start_at, duration_minutes, reason)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [id, req.branchId, patient_id, doctor_id, start_at, duration_minutes, reason]
  );
  await writeAudit(req.user.id, 'book_appointment', 'appointment', id, { patient_id, doctor_id, start_at });
  return sendOk(req, res, rows[0], 201);
});

router.post('/appointments/:id/check-in', authenticate, authorize('REC', 'NUR'), async (req, res) => {
  const qRes = await pool.query("SELECT COALESCE(MAX(queue_no), 0) + 1 AS next_q FROM appointments WHERE DATE(start_at) = CURRENT_DATE");
  const { rows } = await pool.query(
    "UPDATE appointments SET status = 'checked_in', queue_no = $1 WHERE id = $2 RETURNING *",
    [qRes.rows[0].next_q, req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Appointment not found.');
  return sendOk(req, res, rows[0]);
});

// --- LABORATORY ---
router.get('/lab/tests', authenticate, authorize('ALL'), async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM lab_tests ORDER BY name');
  return sendOk(req, res, rows);
});

router.get('/lab/orders', authenticate, authorize('LAB', 'DOC', 'NUR', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT l.*, p.full_name AS patient_name, p.patient_no
    FROM lab_orders l JOIN patients p ON p.id = l.patient_id
    ORDER BY l.created_at DESC
  `);
  return sendOk(req, res, rows);
});

router.post('/lab/orders', authenticate, authorize('DOC', 'LAB'), async (req, res) => {
  const { patient_id, visit_id = null, tests = [], priority = 'routine' } = req.body || {};
  if (!patient_id || tests.length === 0) {
    return sendError(req, res, 422, 'validation_failed', 'patient_id and at least one test ID are required.');
  }
  const priceRes = await pool.query('SELECT COALESCE(SUM(price),0)::numeric(12,2) AS total FROM lab_tests WHERE id = ANY($1::text[])', [tests]);
  const id = genId('lab');
  const { rows } = await pool.query(
    `INSERT INTO lab_orders (id, branch_id, visit_id, patient_id, doctor_id, priority, tests, total_price)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [id, req.branchId, visit_id, patient_id, req.user.id, priority, JSON.stringify(tests), priceRes.rows[0].total]
  );
  await writeAudit(req.user.id, 'create_lab_order', 'lab_order', id, { tests });
  return sendOk(req, res, rows[0], 201);
});

router.post('/lab/orders/:id/results', authenticate, authorize('LAB'), async (req, res) => {
  const { results = [] } = req.body || {};
  const flagged = [];
  for (const r of results) {
    const tRes = await pool.query('SELECT ref_min, ref_max, unit FROM lab_tests WHERE id = $1', [r.test_id]);
    const t = tRes.rows[0];
    let flag = 'normal';
    const num = parseFloat(r.value);
    if (t && !isNaN(num)) {
      if (t.ref_min !== null && num < parseFloat(t.ref_min)) flag = 'low';
      else if (t.ref_max !== null && num > parseFloat(t.ref_max)) flag = 'high';
    }
    flagged.push({ ...r, unit: r.unit || t?.unit || '', flag });
  }
  const { rows } = await pool.query(
    "UPDATE lab_orders SET results = $1, status = 'resulted', updated_at = NOW() WHERE id = $2 RETURNING *",
    [JSON.stringify(flagged), req.params.id]
  );
  return sendOk(req, res, rows[0]);
});

router.post('/lab/orders/:id/verify', authenticate, authorize('LAB'), async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE lab_orders SET status = 'verified', verified_by = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
    [req.user.id, req.params.id]
  );
  await writeAudit(req.user.id, 'verify_lab_order', 'lab_order', req.params.id);
  return sendOk(req, res, rows[0]);
});

// --- SURGERY & OPERATING ROOMS ---
router.get('/surgeries', authenticate, authorize('DOC', 'NUR', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT s.*, p.full_name AS patient_name, u.full_name AS surgeon_name, o.name AS room_name
    FROM surgeries s
    JOIN patients p ON p.id = s.patient_id
    JOIN users u ON u.id = s.surgeon_id
    JOIN operating_rooms o ON o.id = s.operating_room_id
    ORDER BY s.scheduled_start ASC
  `);
  return sendOk(req, res, rows);
});

router.post('/surgeries', authenticate, authorize('DOC'), async (req, res) => {
  const { patient_id, surgeon_id, operating_room_id, procedure_name, scheduled_start, scheduled_end, fee = 1500.00 } = req.body || {};
  const conflict = await pool.query(
    `SELECT id FROM surgeries WHERE status IN ('scheduled','in_progress')
     AND (operating_room_id = $1 OR surgeon_id = $2)
     AND scheduled_start < $4::timestamptz AND scheduled_end > $3::timestamptz`,
    [operating_room_id, surgeon_id, scheduled_start, scheduled_end]
  );
  if (conflict.rows.length > 0) {
    return sendError(req, res, 409, 'conflict', 'Operating room or surgeon has a conflicting surgery.');
  }
  const id = genId('sur');
  const { rows } = await pool.query(
    `INSERT INTO surgeries (id, branch_id, patient_id, surgeon_id, operating_room_id, procedure_name, scheduled_start, scheduled_end, fee)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [id, req.branchId, patient_id, surgeon_id, operating_room_id, procedure_name, scheduled_start, scheduled_end, fee]
  );
  await writeAudit(req.user.id, 'schedule_surgery', 'surgery', id, { procedure_name });
  return sendOk(req, res, rows[0], 201);
});

// --- ROOMS & ADMISSIONS ---
router.get('/rooms', authenticate, authorize('ALL'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT b.id AS bed_id, b.bed_code, b.status AS bed_status, r.id AS room_id, r.room_no, r.ward_type, r.floor, r.daily_rate,
           a.id AS admission_id, p.full_name AS patient_name, a.admitted_at
    FROM beds b
    JOIN rooms r ON r.id = b.room_id
    LEFT JOIN admissions a ON a.bed_id = b.id AND a.status = 'admitted'
    LEFT JOIN patients p ON p.id = a.patient_id
    ORDER BY r.floor, r.room_no, b.bed_code
  `);
  return sendOk(req, res, rows);
});

router.post('/admissions', authenticate, authorize('REC', 'DOC', 'NUR'), async (req, res) => {
  const { patient_id, bed_id, doctor_id, reason = '' } = req.body || {};
  const bedRes = await pool.query('SELECT b.status, r.daily_rate FROM beds b JOIN rooms r ON r.id = b.room_id WHERE b.id = $1', [bed_id]);
  if (!bedRes.rows[0]) return sendError(req, res, 404, 'not_found', 'Bed not found.');
  if (bedRes.rows[0].status !== 'available') return sendError(req, res, 409, 'conflict', 'Selected bed is already occupied.');
  const id = genId('adm');
  await pool.query("UPDATE beds SET status = 'occupied' WHERE id = $1", [bed_id]);
  const { rows } = await pool.query(
    `INSERT INTO admissions (id, branch_id, patient_id, bed_id, doctor_id, reason, daily_rate)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [id, req.branchId, patient_id, bed_id, doctor_id || req.user.id, reason, bedRes.rows[0].daily_rate]
  );
  await writeAudit(req.user.id, 'admit_patient', 'admission', id, { patient_id, bed_id });
  return sendOk(req, res, rows[0], 201);
});

router.post('/admissions/:id/discharge', authenticate, authorize('DOC', 'NUR'), async (req, res) => {
  const { discharge_summary = 'Discharged in stable condition' } = req.body || {};
  const admRes = await pool.query("SELECT * FROM admissions WHERE id = $1 AND status = 'admitted'", [req.params.id]);
  const adm = admRes.rows[0];
  if (!adm) return sendError(req, res, 404, 'not_found', 'Active admission not found.');
  const days = Math.max(1, Math.ceil((Date.now() - new Date(adm.admitted_at).getTime()) / (1000 * 60 * 60 * 24)));
  const roomCharge = (days * parseFloat(adm.daily_rate)).toFixed(2);
  await pool.query("UPDATE admissions SET status = 'discharged', discharged_at = NOW(), discharge_summary = $1 WHERE id = $2", [discharge_summary, adm.id]);
  await pool.query("UPDATE beds SET status = 'available' WHERE id = $1", [adm.bed_id]);
  await writeAudit(req.user.id, 'discharge_patient', 'admission', adm.id, { days, roomCharge });
  return sendOk(req, res, { id: adm.id, status: 'discharged', days, room_charge: { amount: roomCharge, currency: 'USD' } });
});

export default router;
