import express from 'express';
import { pool, genId, writeAudit } from '../db.js';
import { authenticate, authorize, sendError, sendOk } from '../middleware/auth.js';

const router = express.Router();

// --- INVOICES & PAYMENTS ---
router.get('/invoices', authenticate, authorize('ADM', 'CSH', 'ACC', 'REC', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT i.*, p.full_name AS patient_name, p.patient_no,
           COALESCE(json_agg(ii.*) FILTER (WHERE ii.id IS NOT NULL), '[]') AS items
    FROM invoices i
    JOIN patients p ON p.id = i.patient_id
    LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
    GROUP BY i.id, p.full_name, p.patient_no
    ORDER BY i.created_at DESC
  `);
  return sendOk(req, res, rows);
});

router.post('/invoices/:id/finalize', authenticate, authorize('CSH'), async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE invoices SET status = 'finalized' WHERE id = $1 AND status = 'draft' RETURNING *",
    [req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 409, 'conflict', 'Invoice not found or not in draft status.');
  await writeAudit(req.user.id, 'finalize_invoice', 'invoice', req.params.id);
  return sendOk(req, res, rows[0]);
});

router.post('/invoices/:id/void', authenticate, authorize('ACC', 'MGR'), async (req, res) => {
  const { reason = '' } = req.body || {};
  if (!reason.trim()) return sendError(req, res, 422, 'validation_failed', 'Void reason is required.');
  const { rows } = await pool.query(
    "UPDATE invoices SET status = 'void', balance = 0.00 WHERE id = $1 AND status != 'paid' RETURNING *",
    [req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 409, 'conflict', 'Cannot void a paid or missing invoice.');
  await writeAudit(req.user.id, 'void_invoice', 'invoice', req.params.id, { reason });
  return sendOk(req, res, rows[0]);
});

router.post('/payments', authenticate, authorize('CSH'), async (req, res) => {
  const idempKey = req.headers['idempotency-key'] || null;
  if (idempKey) {
    const existing = await pool.query('SELECT * FROM payments WHERE idempotency_key = $1', [idempKey]);
    if (existing.rows[0]) return sendOk(req, res, existing.rows[0], 200);
  }
  const { invoice_id, method, amount, reference = '' } = req.body || {};
  const amt = parseFloat(amount);
  if (!invoice_id || !method || isNaN(amt) || amt <= 0) {
    return sendError(req, res, 422, 'validation_failed', 'Valid invoice_id, method, and positive amount are required.');
  }
  const invRes = await pool.query('SELECT * FROM invoices WHERE id = $1', [invoice_id]);
  const inv = invRes.rows[0];
  if (!inv) return sendError(req, res, 404, 'not_found', 'Invoice not found.');
  if (inv.status === 'void' || inv.status === 'paid') {
    return sendError(req, res, 409, 'conflict', `Cannot record payment on ${inv.status} invoice.`);
  }
  const balance = parseFloat(inv.balance);
  if (amt > balance + 0.001) {
    return sendError(req, res, 422, 'validation_failed', `Payment exceeds remaining balance ($${balance.toFixed(2)}).`);
  }
  const payId = genId('pay');
  const newPaid = (parseFloat(inv.paid) + amt).toFixed(2);
  const newBalance = Math.max(0, balance - amt).toFixed(2);
  const newStatus = parseFloat(newBalance) === 0 ? 'paid' : 'partially_paid';

  await pool.query(
    `INSERT INTO payments (id, invoice_id, method, amount, reference, cashier_id, idempotency_key)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [payId, invoice_id, method, amt.toFixed(2), reference, req.user.id, idempKey]
  );
  await pool.query('UPDATE invoices SET paid = $1, balance = $2, status = $3 WHERE id = $4', [newPaid, newBalance, newStatus, invoice_id]);
  await writeAudit(req.user.id, 'record_payment', 'payment', payId, { invoice_id, method, amount: amt.toFixed(2) });
  return sendOk(req, res, { id: payId, invoice_id, method, amount: amt.toFixed(2), invoice_status: newStatus, new_balance: newBalance }, 201);
});

// --- INSURANCE CLAIMS ---
router.get('/insurance/claims', authenticate, authorize('ADM', 'ACC', 'CSH', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT c.*, p.full_name AS patient_name, ip.name AS provider_name, ip.plan_name
    FROM insurance_claims c
    JOIN patients p ON p.id = c.patient_id
    JOIN insurance_providers ip ON ip.id = c.provider_id
    ORDER BY c.created_at DESC
  `);
  return sendOk(req, res, rows);
});

router.post('/insurance/claims/:id/submit', authenticate, authorize('ACC'), async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE insurance_claims SET status = 'submitted' WHERE id = $1 RETURNING *",
    [req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Claim not found.');
  await writeAudit(req.user.id, 'submit_claim', 'insurance_claim', req.params.id);
  return sendOk(req, res, rows[0]);
});

router.post('/insurance/claims/:id/settle', authenticate, authorize('ACC'), async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE insurance_claims SET status = 'paid' WHERE id = $1 RETURNING *",
    [req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Claim not found.');
  await writeAudit(req.user.id, 'settle_claim', 'insurance_claim', req.params.id);
  return sendOk(req, res, rows[0]);
});

// --- EXPENSES (ADM excluded per Appendix A; ACC creates, MGR approves) ---
router.get('/expenses', authenticate, authorize('ACC', 'MGR'), async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC');
  return sendOk(req, res, rows);
});

router.post('/expenses', authenticate, authorize('ACC'), async (req, res) => {
  const { category, description, amount, expense_date, recurring = 'none' } = req.body || {};
  if (!category || !description || !amount || !expense_date) {
    return sendError(req, res, 422, 'validation_failed', 'category, description, amount, and expense_date are required.');
  }
  const ym = expense_date.slice(0, 7);
  const fp = await pool.query('SELECT status FROM financial_periods WHERE year_month = $1', [ym]);
  if (fp.rows[0]?.status === 'closed') {
    return sendError(req, res, 409, 'period_closed', `Financial period ${ym} is closed.`);
  }
  const id = genId('exp');
  const status = parseFloat(amount) > 2000 ? 'pending' : 'approved';
  const { rows } = await pool.query(
    `INSERT INTO expenses (id, branch_id, category, description, amount, expense_date, recurring, status, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [id, req.branchId, category, description, parseFloat(amount).toFixed(2), expense_date, recurring, status, req.user.id]
  );
  await writeAudit(req.user.id, 'create_expense', 'expense', id, { category, amount, status });
  return sendOk(req, res, rows[0], 201);
});

router.post('/expenses/:id/approve', authenticate, authorize('MGR'), async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE expenses SET status = 'approved' WHERE id = $1 RETURNING *",
    [req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'Expense not found.');
  await writeAudit(req.user.id, 'approve_expense', 'expense', req.params.id);
  return sendOk(req, res, rows[0]);
});

// --- DASHBOARD & LIVE REPORTS ---
router.get('/dashboard/summary', authenticate, authorize('ADM', 'MGR'), async (req, res) => {
  const revRes = await pool.query(`
    SELECT revenue_category AS category, COALESCE(SUM(amount),0)::numeric(12,2) AS amount
    FROM invoice_items ii
    JOIN invoices i ON i.id = ii.invoice_id
    WHERE i.status != 'void'
    GROUP BY revenue_category
  `);
  const expRes = await pool.query(`
    SELECT category, COALESCE(SUM(amount),0)::numeric(12,2) AS amount
    FROM expenses WHERE status = 'approved'
    GROUP BY category
  `);
  const bedsRes = await pool.query(`
    SELECT COUNT(*)::int AS total_beds,
           COUNT(*) FILTER (WHERE status = 'occupied')::int AS occupied_beds
    FROM beds
  `);
  const patRes = await pool.query('SELECT COUNT(*)::int AS total_patients FROM patients');
  const totalRev = revRes.rows.reduce((s, r) => s + parseFloat(r.amount), 0);
  const totalExp = expRes.rows.reduce((s, r) => s + parseFloat(r.amount), 0);
  const profit = totalRev - totalExp;
  const margin = totalRev > 0 ? Number((profit / totalRev).toFixed(3)) : 0;

  return sendOk(req, res, {
    currency: 'USD',
    khr_rate: Number(process.env.KHR_EXCHANGE_RATE || 4050),
    revenue: {
      total: totalRev.toFixed(2),
      by_category: revRes.rows.map(r => ({
        category: r.category,
        amount: r.amount,
        share: totalRev > 0 ? Number((parseFloat(r.amount) / totalRev).toFixed(3)) : 0
      }))
    },
    expenses: {
      total: totalExp.toFixed(2),
      by_category: expRes.rows
    },
    profit: profit.toFixed(2),
    profit_margin: margin,
    operations: {
      total_patients: patRes.rows[0].total_patients,
      total_beds: bedsRes.rows[0].total_beds,
      occupied_beds: bedsRes.rows[0].occupied_beds
    }
  });
});

router.get('/audit-logs', authenticate, authorize('ADM', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT a.*, u.full_name AS user_name, u.role_code
    FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
    ORDER BY a.created_at DESC LIMIT 100
  `);
  return sendOk(req, res, rows);
});

router.get('/branches', authenticate, authorize('ADM', 'MGR'), async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM branches WHERE is_active = TRUE ORDER BY id');
  return sendOk(req, res, rows);
});

export default router;
