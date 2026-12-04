import express from 'express';
import { pool, genId, writeAudit } from '../db.js';
import { authenticate, authorize, sendError, sendOk } from '../middleware/auth.js';
import { postChargeToInvoice } from '../utils/billing.js';

const router = express.Router();

// --- PATIENTS ---
router.get('/patients', authenticate, authorize('ADM', 'REC', 'NUR', 'DOC', 'CSH', 'PHA', 'LAB', 'ACC', 'MGR'), async (req, res) => {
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

router.get('/patients/:id/history', authenticate, authorize('ADM', 'DOC', 'NUR'), async (req, res) => {
  const patRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
  if (!patRes.rows[0]) return sendError(req, res, 404, 'not_found', 'Patient not found.');

  const [visits, labs, prescriptions, admissions, surgeries] = await Promise.all([
    pool.query('SELECT v.*, u.full_name AS doctor_name FROM visits v JOIN users u ON u.id = v.doctor_id WHERE v.patient_id = $1 ORDER BY v.created_at DESC', [req.params.id]),
    pool.query('SELECT * FROM lab_orders WHERE patient_id = $1 ORDER BY created_at DESC', [req.params.id]),
    pool.query('SELECT * FROM prescriptions WHERE patient_id = $1 ORDER BY created_at DESC', [req.params.id]),
    pool.query('SELECT * FROM admissions WHERE patient_id = $1 ORDER BY admitted_at DESC', [req.params.id]),
    pool.query('SELECT * FROM surgeries WHERE patient_id = $1 ORDER BY scheduled_start DESC', [req.params.id])
  ]);

  return sendOk(req, res, {
    patient: patRes.rows[0],
    visits: visits.rows,
    lab_orders: labs.rows,
    prescriptions: prescriptions.rows,
    admissions: admissions.rows,
    surgeries: surgeries.rows
  });
});

router.post('/patients', authenticate, authorize('REC', 'NUR', 'DOC'), async (req, res) => {
  const { full_name, sex, date_of_birth, phone, address, national_id, category = 'self_pay', allergies = [], emergency_contact = {}, confirm_new = false } = req.body || {};
  if (!full_name || !sex || !date_of_birth || !phone) {
    return sendError(req, res, 422, 'validation_failed', 'full_name, sex, date_of_birth, and phone are required.');
  }
  if (!confirm_new) {
    const dup = await pool.query(
      'SELECT id, patient_no, full_name, phone FROM patients WHERE phone = $1 OR (national_id IS NOT NULL AND national_id = $2)',
      [phone, national_id || '']
    );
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

router.get('/appointments', authenticate, authorize('ADM', 'REC', 'DOC', 'NUR', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT a.*, p.full_name AS patient_name, p.patient_no, p.allergies, u.full_name AS doctor_name
    FROM appointments a
    JOIN patients p ON p.id = a.patient_id
    JOIN users u ON u.id = a.doctor_id
    ORDER BY a.start_at ASC
  `);
  return sendOk(req, res, rows);
});

router.post('/appointments', authenticate, authorize('REC'), async (req, res) => {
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

router.post('/appointments/:id/cancel', authenticate, authorize('REC'), async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE appointments SET status = 'cancelled' WHERE id = $1 RETURNING *",
    [req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Appointment not found.');
  await writeAudit(req.user.id, 'cancel_appointment', 'appointment', req.params.id);
  return sendOk(req, res, rows[0]);
});

router.post('/appointments/:id/check-in', authenticate, authorize('REC'), async (req, res) => {
  const qRes = await pool.query("SELECT COALESCE(MAX(queue_no), 0) + 1 AS next_q FROM appointments WHERE DATE(start_at) = CURRENT_DATE");
  const { rows } = await pool.query(
    "UPDATE appointments SET status = 'checked_in', queue_no = $1 WHERE id = $2 RETURNING *",
    [qRes.rows[0].next_q, req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Appointment not found.');
  await writeAudit(req.user.id, 'check_in_appointment', 'appointment', req.params.id, { queue_no: qRes.rows[0].next_q });
  return sendOk(req, res, rows[0]);
});

// --- CONSULTATIONS / VISITS ---
router.get('/visits', authenticate, authorize('ADM', 'DOC', 'NUR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT v.*, p.full_name AS patient_name, p.patient_no, p.allergies, u.full_name AS doctor_name
    FROM visits v
    JOIN patients p ON p.id = v.patient_id
    JOIN users u ON u.id = v.doctor_id
    ORDER BY v.created_at DESC
  `);
  return sendOk(req, res, rows);
});

router.get('/visits/:id', authenticate, authorize('ADM', 'DOC', 'NUR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT v.*, p.full_name AS patient_name, p.patient_no, p.allergies, u.full_name AS doctor_name
    FROM visits v
    JOIN patients p ON p.id = v.patient_id
    JOIN users u ON u.id = v.doctor_id
    WHERE v.id = $1
  `, [req.params.id]);
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Visit not found.');
  return sendOk(req, res, rows[0]);
});

router.post('/visits', authenticate, authorize('DOC', 'REC'), async (req, res) => {
  const { patient_id, doctor_id, appointment_id = null, visit_type = 'OPD', chief_complaint = '', consultation_fee = 10.00 } = req.body || {};
  const resolvedDoctorId = doctor_id || (req.user.role === 'DOC' ? req.user.id : null);
  if (!patient_id || !resolvedDoctorId) {
    return sendError(req, res, 422, 'validation_failed', 'patient_id and doctor_id are required.');
  }
  const id = genId('vis');
  const { rows } = await pool.query(
    `INSERT INTO visits (id, branch_id, patient_id, doctor_id, appointment_id, visit_type, chief_complaint, consultation_fee)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [id, req.branchId, patient_id, resolvedDoctorId, appointment_id, visit_type, chief_complaint, consultation_fee]
  );
  if (appointment_id) {
    await pool.query("UPDATE appointments SET status = 'completed' WHERE id = $1", [appointment_id]);
  }
  await writeAudit(req.user.id, 'start_visit', 'visit', id, { patient_id, appointment_id });
  return sendOk(req, res, rows[0], 201);
});

router.patch('/visits/:id', authenticate, authorize('DOC', 'NUR'), async (req, res) => {
  const { chief_complaint, vitals, examination, treatment_plan } = req.body || {};
  const { rows } = await pool.query(
    `UPDATE visits
     SET chief_complaint = COALESCE($1, chief_complaint),
         vitals = COALESCE($2::jsonb, vitals),
         examination = COALESCE($3, examination),
         treatment_plan = COALESCE($4, treatment_plan),
         updated_at = NOW()
     WHERE id = $5 AND status = 'open'
     RETURNING *`,
    [
      chief_complaint ?? null,
      vitals ? JSON.stringify(vitals) : null,
      examination ?? null,
      treatment_plan ?? null,
      req.params.id
    ]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Active visit not found.');
  await writeAudit(req.user.id, 'update_visit', 'visit', req.params.id);
  return sendOk(req, res, rows[0]);
});

router.post('/visits/:id/diagnoses', authenticate, authorize('DOC'), async (req, res) => {
  const { code = '', description } = req.body || {};
  if (!description) return sendError(req, res, 422, 'validation_failed', 'Diagnosis description is required.');
  const diagEntry = { id: genId('diag'), code, description, added_by: req.user.id, added_at: new Date().toISOString() };
  const { rows } = await pool.query(
    `UPDATE visits
     SET diagnoses = diagnoses || $1::jsonb, updated_at = NOW()
     WHERE id = $2 RETURNING *`,
    [JSON.stringify([diagEntry]), req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Visit not found.');
  await writeAudit(req.user.id, 'add_diagnosis', 'visit', req.params.id, { description });
  return sendOk(req, res, rows[0], 201);
});

router.post('/visits/:id/prescriptions', authenticate, authorize('DOC'), async (req, res) => {
  const { items = [], notes = '', override_allergy = false } = req.body || {};
  if (!items.length) return sendError(req, res, 422, 'validation_failed', 'At least one prescription item is required.');

  const visRes = await pool.query(
    'SELECT v.*, p.allergies FROM visits v JOIN patients p ON p.id = v.patient_id WHERE v.id = $1',
    [req.params.id]
  );
  const visit = visRes.rows[0];
  if (!visit) return sendError(req, res, 404, 'not_found', 'Visit not found.');

  const allergies = (visit.allergies || []).map(a => String(a).toLowerCase());
  const enrichedItems = [];
  const allergyConflicts = [];

  for (const item of items) {
    const medRes = await pool.query('SELECT id, name, generic_name, strength, form FROM medicines WHERE id = $1', [item.medicine_id]);
    const med = medRes.rows[0];
    if (!med) return sendError(req, res, 404, 'not_found', `Medicine ${item.medicine_id} not found.`);

    const medText = `${med.name} ${med.generic_name}`.toLowerCase();
    for (const allergen of allergies) {
      if (allergen && medText.includes(allergen)) {
        allergyConflicts.push({ medicine: med.name, allergen });
      }
    }
    enrichedItems.push({
      medicine_id: med.id,
      medicine_name: med.name,
      dose: item.dose || '',
      frequency: item.frequency || '',
      duration_days: Number(item.duration_days) || 1,
      quantity: Number(item.quantity) || 1
    });
  }

  if (allergyConflicts.length > 0 && !override_allergy) {
    return sendError(
      req,
      res,
      409,
      'conflict',
      'Allergy conflict detected! Confirm override_allergy: true if clinically justified.',
      allergyConflicts
    );
  }

  const rxId = genId('rx');
  const { rows } = await pool.query(
    `INSERT INTO prescriptions (id, branch_id, visit_id, patient_id, doctor_id, items, notes, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING *`,
    [rxId, req.branchId, visit.id, visit.patient_id, req.user.id, JSON.stringify(enrichedItems), notes]
  );
  await writeAudit(req.user.id, 'create_prescription', 'prescription', rxId, { visit_id: visit.id });
  return sendOk(req, res, rows[0], 201);
});

router.post('/visits/:id/close', authenticate, authorize('DOC'), async (req, res) => {
  const visRes = await pool.query('SELECT * FROM visits WHERE id = $1', [req.params.id]);
  const visit = visRes.rows[0];
  if (!visit) return sendError(req, res, 404, 'not_found', 'Visit not found.');
  if (visit.status === 'closed') return sendError(req, res, 409, 'conflict', 'Visit is already closed.');

  const { rows } = await pool.query(
    "UPDATE visits SET status = 'closed', is_billed = TRUE, closed_at = NOW(), updated_at = NOW() WHERE id = $1 RETURNING *",
    [visit.id]
  );

  let invoice = null;
  if (!visit.is_billed) {
    invoice = await postChargeToInvoice(pool, {
      branchId: visit.branch_id,
      patientId: visit.patient_id,
      visitId: visit.id,
      description: `Outpatient Consultation (${visit.id})`,
      revenueCategory: 'consultation',
      quantity: 1,
      unitPrice: visit.consultation_fee || 10.00
    });
  }

  await writeAudit(req.user.id, 'close_visit', 'visit', visit.id, { billed: visit.consultation_fee });
  return sendOk(req, res, { visit: rows[0], invoice });
});

// --- LABORATORY ---
router.get('/lab/tests', authenticate, authorize('ALL'), async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM lab_tests ORDER BY name');
  return sendOk(req, res, rows);
});

router.get('/lab/orders', authenticate, authorize('ADM', 'LAB', 'DOC', 'NUR', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT l.*, p.full_name AS patient_name, p.patient_no
    FROM lab_orders l JOIN patients p ON p.id = l.patient_id
    ORDER BY l.created_at DESC
  `);
  return sendOk(req, res, rows);
});

router.post('/lab/orders', authenticate, authorize('DOC'), async (req, res) => {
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

router.post('/lab/orders/:id/collect', authenticate, authorize('LAB', 'NUR'), async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE lab_orders SET status = 'collected', updated_at = NOW() WHERE id = $1 RETURNING *",
    [req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Lab order not found.');
  await writeAudit(req.user.id, 'collect_lab_sample', 'lab_order', req.params.id);
  return sendOk(req, res, rows[0]);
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
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Lab order not found.');
  return sendOk(req, res, rows[0]);
});

router.post('/lab/orders/:id/verify', authenticate, authorize('LAB'), async (req, res) => {
  const curRes = await pool.query('SELECT * FROM lab_orders WHERE id = $1', [req.params.id]);
  const order = curRes.rows[0];
  if (!order) return sendError(req, res, 404, 'not_found', 'Lab order not found.');

  const { rows } = await pool.query(
    "UPDATE lab_orders SET status = 'verified', verified_by = $1, is_billed = TRUE, updated_at = NOW() WHERE id = $2 RETURNING *",
    [req.user.id, req.params.id]
  );

  if (!order.is_billed && parseFloat(order.total_price) > 0) {
    await postChargeToInvoice(pool, {
      branchId: order.branch_id,
      patientId: order.patient_id,
      visitId: order.visit_id,
      description: `Laboratory Panel (${order.id})`,
      revenueCategory: 'laboratory',
      quantity: 1,
      unitPrice: order.total_price
    });
  }

  await writeAudit(req.user.id, 'verify_lab_order', 'lab_order', req.params.id);
  return sendOk(req, res, rows[0]);
});

// --- SURGERY & OPERATING ROOMS ---
router.get('/surgeries', authenticate, authorize('ADM', 'DOC', 'NUR', 'MGR'), async (req, res) => {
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

router.post('/surgeries/:id/complete', authenticate, authorize('DOC'), async (req, res) => {
  const surRes = await pool.query('SELECT * FROM surgeries WHERE id = $1', [req.params.id]);
  const sur = surRes.rows[0];
  if (!sur) return sendError(req, res, 404, 'not_found', 'Surgery not found.');

  const { rows } = await pool.query(
    "UPDATE surgeries SET status = 'completed', is_billed = TRUE WHERE id = $1 RETURNING *",
    [sur.id]
  );

  if (!sur.is_billed && parseFloat(sur.fee) > 0) {
    await postChargeToInvoice(pool, {
      branchId: sur.branch_id,
      patientId: sur.patient_id,
      description: `Surgery: ${sur.procedure_name} (${sur.id})`,
      revenueCategory: 'surgery',
      quantity: 1,
      unitPrice: sur.fee
    });
  }

  await writeAudit(req.user.id, 'complete_surgery', 'surgery', sur.id);
  return sendOk(req, res, rows[0]);
});

// --- ROOMS, RESERVATIONS & ADMISSIONS (Transactional + Transfer + Check-in) ---
router.get('/rooms', authenticate, authorize('ALL'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT b.id AS bed_id, b.bed_code, b.status AS bed_status,
           r.id AS room_id, r.room_no, r.ward_type, r.floor, r.daily_rate, r.housekeeping_status,
           a.id AS admission_id, a.status AS admission_status, a.reason, a.expected_days, a.booked_via, a.admitted_at,
           p.id AS patient_id, p.patient_no, p.full_name AS patient_name, p.phone AS patient_phone,
           u.full_name AS doctor_name
    FROM beds b
    JOIN rooms r ON r.id = b.room_id
    LEFT JOIN admissions a ON a.bed_id = b.id AND a.status IN ('admitted', 'reserved')
    LEFT JOIN patients p ON p.id = a.patient_id
    LEFT JOIN users u ON u.id = a.doctor_id
    ORDER BY r.floor ASC, r.room_no ASC, b.bed_code ASC
  `);

  const enriched = rows.map(row => {
    if (row.admission_status === 'admitted' && row.admitted_at) {
      const days = Math.max(1, Math.ceil((Date.now() - new Date(row.admitted_at).getTime()) / (1000 * 60 * 60 * 24)));
      return { ...row, accrued_days: days, accrued_charge: (days * parseFloat(row.daily_rate)).toFixed(2) };
    }
    return { ...row, accrued_days: 0, accrued_charge: '0.00' };
  });

  return sendOk(req, res, enriched);
});

router.post('/admissions', authenticate, authorize('REC', 'DOC', 'NUR'), async (req, res) => {
  const { patient_id, bed_id, doctor_id, reason = '', expected_days = 1 } = req.body || {};
  if (!patient_id || !bed_id) {
    return sendError(req, res, 422, 'validation_failed', 'patient_id and bed_id are required.');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Prevent admitting a patient who already has an active bed or reservation
    const activeStay = await client.query(
      "SELECT id, status FROM admissions WHERE patient_id = $1 AND status IN ('admitted', 'reserved')",
      [patient_id]
    );
    if (activeStay.rows.length > 0) {
      throw { status: 409, code: 'conflict', message: `Patient already has an active ${activeStay.rows[0].status} room (${activeStay.rows[0].id}).` };
    }

    const bedRes = await client.query(
      'SELECT b.id, b.status, r.daily_rate FROM beds b JOIN rooms r ON r.id = b.room_id WHERE b.id = $1 FOR UPDATE OF b',
      [bed_id]
    );
    if (!bedRes.rows[0]) throw { status: 404, code: 'not_found', message: 'Bed not found.' };
    if (bedRes.rows[0].status !== 'available') {
      throw { status: 409, code: 'conflict', message: `Bed is currently ${bedRes.rows[0].status}.` };
    }

    let resolvedDoc = doctor_id;
    if (!resolvedDoc) {
      const docRes = await client.query("SELECT id FROM users WHERE role_code = 'DOC' AND is_active = TRUE LIMIT 1");
      resolvedDoc = docRes.rows[0]?.id || req.user.id;
    }

    const id = genId('adm');
    await client.query("UPDATE beds SET status = 'occupied' WHERE id = $1", [bed_id]);
    const { rows } = await client.query(
      `INSERT INTO admissions (id, branch_id, patient_id, bed_id, doctor_id, reason, daily_rate, expected_days, booked_via, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'staff','admitted') RETURNING *`,
      [id, req.branchId, patient_id, bed_id, resolvedDoc, reason, bedRes.rows[0].daily_rate, Math.max(1, Number(expected_days) || 1)]
    );

    await client.query('COMMIT');
    await writeAudit(req.user.id, 'admit_patient', 'admission', id, { patient_id, bed_id });
    return sendOk(req, res, rows[0], 201);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return sendError(req, res, err.status, err.code, err.message);
    return sendError(req, res, 500, 'internal_error', err.message);
  } finally {
    client.release();
  }
});

// Confirm check-in for an online customer room reservation
router.post('/admissions/:id/confirm-checkin', authenticate, authorize('REC', 'NUR', 'DOC'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const admRes = await client.query("SELECT * FROM admissions WHERE id = $1 AND status = 'reserved' FOR UPDATE", [req.params.id]);
    const adm = admRes.rows[0];
    if (!adm) throw { status: 404, code: 'not_found', message: 'Reserved room booking not found.' };

    await client.query("UPDATE beds SET status = 'occupied' WHERE id = $1", [adm.bed_id]);
    const { rows } = await client.query(
      "UPDATE admissions SET status = 'admitted', admitted_at = NOW() WHERE id = $1 RETURNING *",
      [adm.id]
    );
    await client.query('COMMIT');
    await writeAudit(req.user.id, 'confirm_room_checkin', 'admission', adm.id, { bed_id: adm.bed_id });
    return sendOk(req, res, rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return sendError(req, res, err.status, err.code, err.message);
    return sendError(req, res, 500, 'internal_error', err.message);
  } finally {
    client.release();
  }
});

// Transfer admitted patient to another available bed (API Doc 5.6)
router.post('/admissions/:id/transfer', authenticate, authorize('NUR', 'DOC'), async (req, res) => {
  const { target_bed_id } = req.body || {};
  if (!target_bed_id) return sendError(req, res, 422, 'validation_failed', 'target_bed_id is required.');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const admRes = await client.query("SELECT * FROM admissions WHERE id = $1 AND status = 'admitted' FOR UPDATE", [req.params.id]);
    const adm = admRes.rows[0];
    if (!adm) throw { status: 404, code: 'not_found', message: 'Active admission not found.' };

    const newBedRes = await client.query(
      'SELECT b.id, b.status, r.daily_rate FROM beds b JOIN rooms r ON r.id = b.room_id WHERE b.id = $1 FOR UPDATE OF b',
      [target_bed_id]
    );
    if (!newBedRes.rows[0]) throw { status: 404, code: 'not_found', message: 'Target bed not found.' };
    if (newBedRes.rows[0].status !== 'available') throw { status: 409, code: 'conflict', message: 'Target bed is not available.' };

    await client.query("UPDATE beds SET status = 'available' WHERE id = $1", [adm.bed_id]);
    await client.query("UPDATE beds SET status = 'occupied' WHERE id = $1", [target_bed_id]);
    const { rows } = await client.query(
      'UPDATE admissions SET bed_id = $1, daily_rate = $2 WHERE id = $3 RETURNING *',
      [target_bed_id, newBedRes.rows[0].daily_rate, adm.id]
    );

    await client.query('COMMIT');
    await writeAudit(req.user.id, 'transfer_bed', 'admission', adm.id, { from_bed: adm.bed_id, to_bed: target_bed_id });
    return sendOk(req, res, rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return sendError(req, res, err.status, err.code, err.message);
    return sendError(req, res, 500, 'internal_error', err.message);
  } finally {
    client.release();
  }
});

// Cancel a room reservation
router.post('/admissions/:id/cancel', authenticate, authorize('REC', 'NUR', 'DOC'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const admRes = await client.query("SELECT * FROM admissions WHERE id = $1 AND status = 'reserved' FOR UPDATE", [req.params.id]);
    const adm = admRes.rows[0];
    if (!adm) throw { status: 404, code: 'not_found', message: 'Reserved booking not found.' };

    await client.query("UPDATE beds SET status = 'available' WHERE id = $1", [adm.bed_id]);
    const { rows } = await client.query("UPDATE admissions SET status = 'cancelled' WHERE id = $1 RETURNING *", [adm.id]);
    await client.query('COMMIT');
    await writeAudit(req.user.id, 'cancel_room_booking', 'admission', adm.id);
    return sendOk(req, res, rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return sendError(req, res, err.status, err.code, err.message);
    return sendError(req, res, 500, 'internal_error', err.message);
  } finally {
    client.release();
  }
});

router.post('/admissions/:id/discharge', authenticate, authorize('DOC'), async (req, res) => {
  const { discharge_summary = 'Discharged in stable condition' } = req.body || {};
  const admRes = await pool.query("SELECT * FROM admissions WHERE id = $1 AND status = 'admitted'", [req.params.id]);
  const adm = admRes.rows[0];
  if (!adm) return sendError(req, res, 404, 'not_found', 'Active admission not found.');
  const days = Math.max(1, Math.ceil((Date.now() - new Date(adm.admitted_at).getTime()) / (1000 * 60 * 60 * 24)));
  const roomCharge = (days * parseFloat(adm.daily_rate)).toFixed(2);
  await pool.query(
    "UPDATE admissions SET status = 'discharged', discharged_at = NOW(), discharge_summary = $1, is_billed = TRUE WHERE id = $2",
    [discharge_summary, adm.id]
  );
  await pool.query("UPDATE beds SET status = 'available' WHERE id = $1", [adm.bed_id]);

  if (!adm.is_billed && parseFloat(roomCharge) > 0) {
    await postChargeToInvoice(pool, {
      branchId: adm.branch_id,
      patientId: adm.patient_id,
      admissionId: adm.id,
      description: `Inpatient Room Charge (${days} day${days > 1 ? 's' : ''} @ $${adm.daily_rate}/day)`,
      revenueCategory: 'room_insurance',
      quantity: days,
      unitPrice: adm.daily_rate
    });
  }

  await writeAudit(req.user.id, 'discharge_patient', 'admission', adm.id, { days, roomCharge });
  return sendOk(req, res, { id: adm.id, status: 'discharged', days, room_charge: { amount: roomCharge, currency: 'USD' } });
});

export default router;
