import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool, genId, writeAudit } from '../db.js';
import { authenticate, authorize, JWT_SECRET, sendError, sendOk } from '../middleware/auth.js';

const router = express.Router();

// 1. Public Hospital Info (Doctors, Lab Catalogue, Rooms & Available Beds)
router.get('/portal/public-info', async (req, res) => {
  const [doctors, labTests, rooms, bedsList, bedSummary, medicines] = await Promise.all([
    pool.query("SELECT id, full_name, department FROM users WHERE role_code = 'DOC' AND is_active = TRUE ORDER BY full_name"),
    pool.query('SELECT id, code, name, sample_type, price FROM lab_tests ORDER BY name'),
    pool.query('SELECT DISTINCT ward_type, floor, daily_rate FROM rooms ORDER BY daily_rate ASC'),
    pool.query(`
      SELECT b.id AS bed_id, b.bed_code, b.status AS bed_status,
             r.id AS room_id, r.room_no, r.ward_type, r.floor, r.daily_rate
      FROM beds b
      JOIN rooms r ON r.id = b.room_id
      ORDER BY r.floor ASC, r.room_no ASC, b.bed_code ASC
    `),
    pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'available')::int AS available FROM beds"),
    pool.query(`
      SELECT m.id, m.name, m.generic_name, m.form, m.strength, m.unit, m.category, m.selling_price,
             COALESCE(SUM(CASE WHEN sb.expiry_date > CURRENT_DATE THEN sb.quantity ELSE 0 END), 0)::int AS available_stock
      FROM medicines m
      LEFT JOIN stock_batches sb ON sb.medicine_id = m.id
      WHERE m.is_active = TRUE
      GROUP BY m.id
      ORDER BY m.name ASC
    `)
  ]);

  return sendOk(req, res, {
    doctors: doctors.rows,
    lab_tests: labTests.rows,
    room_tariffs: rooms.rows,
    beds: bedsList.rows,
    bed_availability: bedSummary.rows[0],
    medicines: medicines.rows
  });
});

// 2. Public Contact Form Submission (Recorded in Audit Log)
router.post('/portal/contact', async (req, res) => {
  const { full_name, phone, subject = 'General Inquiry', message } = req.body || {};
  if (!full_name || !phone || !message) {
    return sendError(req, res, 422, 'validation_failed', 'Name, phone number, and message are required.');
  }
  await writeAudit(null, 'public_contact_inquiry', 'contact', phone, { full_name, phone, subject, message });
  return sendOk(req, res, { received: true }, 201);
});

// 3. Customer Self-Registration (or Activation of Existing Receptionist Record)
router.post('/portal/register', async (req, res) => {
  const { full_name, sex = 'other', date_of_birth, phone, password, address = '', allergies = [] } = req.body || {};
  if (!phone || !password || password.length < 6) {
    return sendError(req, res, 422, 'validation_failed', 'Phone number and a password (min 6 chars) are required.');
  }

  const hash = await bcrypt.hash(password, 10);
  const existing = await pool.query('SELECT * FROM patients WHERE phone = $1 LIMIT 1', [phone.trim()]);
  let patient = existing.rows[0];

  if (patient) {
    if (patient.portal_password_hash) {
      return sendError(req, res, 409, 'conflict', 'An online account already exists for this phone number. Please sign in.');
    }
    const updated = await pool.query(
      'UPDATE patients SET portal_password_hash = $1 WHERE id = $2 RETURNING *',
      [hash, patient.id]
    );
    patient = updated.rows[0];
  } else {
    if (!full_name || !date_of_birth) {
      return sendError(req, res, 422, 'validation_failed', 'full_name and date_of_birth are required for new patients.');
    }
    const id = genId('pat');
    const countRes = await pool.query('SELECT COUNT(*)::int AS c FROM patients');
    const patient_no = `P-${String(countRes.rows[0].c + 123).padStart(6, '0')}`;
    const inserted = await pool.query(
      `INSERT INTO patients (id, patient_no, branch_id, full_name, sex, date_of_birth, phone, address, category, allergies, portal_password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'self_pay',$9,$10) RETURNING *`,
      [id, patient_no, req.branchId, full_name, sex, date_of_birth, phone.trim(), address, JSON.stringify(allergies), hash]
    );
    patient = inserted.rows[0];
  }

  const token = jwt.sign(
    { id: patient.id, patient_no: patient.patient_no, name: patient.full_name, role: 'PAT', branch_id: patient.branch_id },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
  await writeAudit(null, 'patient_portal_register', 'patient', patient.id, { patient_no: patient.patient_no });

  return sendOk(req, res, {
    access_token: token,
    user: { id: patient.id, patient_no: patient.patient_no, name: patient.full_name, phone: patient.phone, role: 'PAT' }
  }, 201);
});

// 4. Customer Login (by Phone or Patient No like P-000123)
router.post('/portal/login', async (req, res) => {
  const { identifier, password } = req.body || {};
  if (!identifier || !password) {
    return sendError(req, res, 422, 'validation_failed', 'Phone number (or Patient ID) and password are required.');
  }

  const { rows } = await pool.query(
    'SELECT * FROM patients WHERE phone = $1 OR UPPER(patient_no) = UPPER($1) LIMIT 1',
    [identifier.trim()]
  );
  const patient = rows[0];
  if (!patient || !patient.portal_password_hash) {
    return sendError(req, res, 401, 'unauthenticated', 'Invalid credentials or portal account not yet activated.');
  }

  const valid = await bcrypt.compare(password, patient.portal_password_hash);
  if (!valid) {
    return sendError(req, res, 401, 'unauthenticated', 'Invalid credentials.');
  }

  const token = jwt.sign(
    { id: patient.id, patient_no: patient.patient_no, name: patient.full_name, role: 'PAT', branch_id: patient.branch_id },
    JWT_SECRET,
    { expiresIn: '12h' }
  );

  return sendOk(req, res, {
    access_token: token,
    user: { id: patient.id, patient_no: patient.patient_no, name: patient.full_name, phone: patient.phone, role: 'PAT' }
  });
});

// 5. Customer Personal Dashboard (Appointments, Room Bookings, Visits, Verified Labs, Bills)
router.get('/portal/me', authenticate, authorize('PAT'), async (req, res) => {
  const patId = req.user.id;
  const [patRes, aptsRes, roomBookingsRes, visitsRes, rxRes, labsRes, invRes] = await Promise.all([
    pool.query('SELECT id, patient_no, full_name, sex, date_of_birth, phone, address, category, allergies FROM patients WHERE id = $1', [patId]),
    pool.query(`
      SELECT a.*, u.full_name AS doctor_name, u.department
      FROM appointments a
      JOIN users u ON u.id = a.doctor_id
      WHERE a.patient_id = $1
      ORDER BY a.start_at DESC
    `, [patId]),
    pool.query(`
      SELECT adm.*, b.bed_code, r.room_no, r.ward_type, r.floor, u.full_name AS doctor_name
      FROM admissions adm
      JOIN beds b ON b.id = adm.bed_id
      JOIN rooms r ON r.id = b.room_id
      LEFT JOIN users u ON u.id = adm.doctor_id
      WHERE adm.patient_id = $1
      ORDER BY adm.admitted_at DESC
    `, [patId]),
    pool.query(`
      SELECT v.id, v.visit_type, v.chief_complaint, v.diagnoses, v.treatment_plan, v.status, v.created_at, u.full_name AS doctor_name
      FROM visits v
      JOIN users u ON u.id = v.doctor_id
      WHERE v.patient_id = $1
      ORDER BY v.created_at DESC
    `, [patId]),
    pool.query('SELECT * FROM prescriptions WHERE patient_id = $1 ORDER BY created_at DESC', [patId]),
    pool.query('SELECT id, priority, tests, results, status, total_price, created_at FROM lab_orders WHERE patient_id = $1 ORDER BY created_at DESC', [patId]),
    pool.query(`
      SELECT i.*, COALESCE(json_agg(ii.*) FILTER (WHERE ii.id IS NOT NULL), '[]') AS items
      FROM invoices i
      LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
      WHERE i.patient_id = $1
      GROUP BY i.id
      ORDER BY i.created_at DESC
    `, [patId])
  ]);

  const safeLabs = labsRes.rows.map(l => ({
    ...l,
    results: l.status === 'verified' ? l.results : []
  }));

  return sendOk(req, res, {
    profile: patRes.rows[0],
    appointments: aptsRes.rows,
    room_bookings: roomBookingsRes.rows,
    visits: visitsRes.rows,
    prescriptions: rxRes.rows,
    lab_orders: safeLabs,
    invoices: invRes.rows
  });
});

// 6. Customer Online Appointment Booking
router.post('/portal/appointments', authenticate, authorize('PAT'), async (req, res) => {
  const { doctor_id, start_at, duration_minutes = 20, reason = '' } = req.body || {};
  if (!doctor_id || !start_at) {
    return sendError(req, res, 422, 'validation_failed', 'doctor_id and start_at are required.');
  }

  const conflict = await pool.query(
    `SELECT id FROM appointments WHERE doctor_id = $1 AND status IN ('booked','checked_in')
     AND start_at < ($2::timestamptz + ($3 || ' minutes')::interval)
     AND (start_at + (duration_minutes || ' minutes')::interval) > $2::timestamptz`,
    [doctor_id, start_at, duration_minutes]
  );
  if (conflict.rows.length > 0) {
    return sendError(req, res, 409, 'conflict', 'This doctor is already booked at that time. Please pick another slot.');
  }

  const id = genId('apt');
  const { rows } = await pool.query(
    `INSERT INTO appointments (id, branch_id, patient_id, doctor_id, start_at, duration_minutes, reason)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [id, req.branchId, req.user.id, doctor_id, start_at, duration_minutes, reason]
  );
  await writeAudit(null, 'patient_book_appointment', 'appointment', id, { patient_id: req.user.id, doctor_id, start_at });
  return sendOk(req, res, rows[0], 201);
});

router.post('/portal/appointments/:id/cancel', authenticate, authorize('PAT'), async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE appointments SET status = 'cancelled' WHERE id = $1 AND patient_id = $2 AND status = 'booked' RETURNING *",
    [req.params.id, req.user.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Booked appointment not found.');
  return sendOk(req, res, rows[0]);
});

// 7. Customer Online Inpatient Room / Bed Reservation (Atomic Transaction)
router.post('/portal/room-bookings', authenticate, authorize('PAT'), async (req, res) => {
  const { bed_id, doctor_id = null, check_in_date, expected_days = 1, reason = '' } = req.body || {};
  if (!bed_id) {
    return sendError(req, res, 422, 'validation_failed', 'Please select an available bed.');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Prevent double room booking for same patient
    const existingStay = await client.query(
      "SELECT id, status FROM admissions WHERE patient_id = $1 AND status IN ('reserved', 'admitted')",
      [req.user.id]
    );
    if (existingStay.rows.length > 0) {
      throw { status: 409, code: 'conflict', message: `You already have an active room (${existingStay.rows[0].status}).` };
    }

    const bedRes = await client.query(
      'SELECT b.id, b.bed_code, b.status, r.room_no, r.ward_type, r.daily_rate FROM beds b JOIN rooms r ON r.id = b.room_id WHERE b.id = $1 FOR UPDATE OF b',
      [bed_id]
    );
    const bed = bedRes.rows[0];
    if (!bed) throw { status: 404, code: 'not_found', message: 'Selected bed not found.' };
    if (bed.status !== 'available') {
      throw { status: 409, code: 'conflict', message: 'This bed was just taken. Please select another available bed.' };
    }

    let resolvedDoc = doctor_id;
    if (!resolvedDoc) {
      const dRes = await client.query("SELECT id FROM users WHERE role_code = 'DOC' AND is_active = TRUE LIMIT 1");
      resolvedDoc = dRes.rows[0]?.id;
    }

    const id = genId('adm');
    const days = Math.max(1, Number(expected_days) || 1);
    const startTs = check_in_date ? new Date(check_in_date).toISOString() : new Date().toISOString();

    await client.query("UPDATE beds SET status = 'reserved' WHERE id = $1", [bed_id]);
    const { rows } = await client.query(
      `INSERT INTO admissions (id, branch_id, patient_id, bed_id, doctor_id, reason, daily_rate, expected_days, booked_via, status, admitted_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'portal','reserved',$9) RETURNING *`,
      [id, req.branchId, req.user.id, bed_id, resolvedDoc, reason || 'Online Room Reservation', bed.daily_rate, days, startTs]
    );

    await client.query('COMMIT');
    await writeAudit(null, 'patient_book_room', 'admission', id, { patient_id: req.user.id, bed_code: bed.bed_code, days });
    return sendOk(req, res, { ...rows[0], bed_code: bed.bed_code, room_no: bed.room_no, ward_type: bed.ward_type }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return sendError(req, res, err.status, err.code, err.message);
    return sendError(req, res, 500, 'internal_error', err.message);
  } finally {
    client.release();
  }
});

router.post('/portal/room-bookings/:id/cancel', authenticate, authorize('PAT'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const admRes = await client.query(
      "SELECT * FROM admissions WHERE id = $1 AND patient_id = $2 AND status = 'reserved' FOR UPDATE",
      [req.params.id, req.user.id]
    );
    const adm = admRes.rows[0];
    if (!adm) throw { status: 404, code: 'not_found', message: 'Pending room reservation not found.' };

    await client.query("UPDATE beds SET status = 'available' WHERE id = $1", [adm.bed_id]);
    const { rows } = await client.query("UPDATE admissions SET status = 'cancelled' WHERE id = $1 RETURNING *", [adm.id]);
    await client.query('COMMIT');
    return sendOk(req, res, rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return sendError(req, res, err.status, err.code, err.message);
    return sendError(req, res, 500, 'internal_error', err.message);
  } finally {
    client.release();
  }
});

export default router;
