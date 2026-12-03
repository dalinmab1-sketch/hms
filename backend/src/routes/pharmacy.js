import express from 'express';
import { pool, genId, writeAudit } from '../db.js';
import { authenticate, authorize, sendError, sendOk } from '../middleware/auth.js';

const router = express.Router();

router.get('/medicines', authenticate, authorize('ALL'), async (req, res) => {
  const { rows } = await pool.query(`
    SELECT m.*,
           COALESCE(SUM(CASE WHEN sb.expiry_date > CURRENT_DATE THEN sb.quantity ELSE 0 END), 0)::int AS available_stock,
           COALESCE(SUM(CASE WHEN sb.expiry_date <= CURRENT_DATE THEN sb.quantity ELSE 0 END), 0)::int AS expired_stock,
           MIN(CASE WHEN sb.expiry_date > CURRENT_DATE AND sb.quantity > 0 THEN sb.expiry_date END) AS earliest_expiry
    FROM medicines m
    LEFT JOIN stock_batches sb ON sb.medicine_id = m.id
    GROUP BY m.id
    ORDER BY m.name
  `);
  return sendOk(req, res, rows);
});

router.get('/inventory/alerts', authenticate, authorize('PHA', 'MGR'), async (req, res) => {
  const lowStock = await pool.query(`
    SELECT m.id, m.name, m.reorder_level,
           COALESCE(SUM(CASE WHEN sb.expiry_date > CURRENT_DATE THEN sb.quantity ELSE 0 END), 0)::int AS available_stock
    FROM medicines m
    LEFT JOIN stock_batches sb ON sb.medicine_id = m.id
    GROUP BY m.id
    HAVING COALESCE(SUM(CASE WHEN sb.expiry_date > CURRENT_DATE THEN sb.quantity ELSE 0 END), 0) < m.reorder_level
  `);
  const nearExpiry = await pool.query(`
    SELECT sb.*, m.name AS medicine_name, (sb.expiry_date - CURRENT_DATE) AS days_to_expiry
    FROM stock_batches sb
    JOIN medicines m ON m.id = sb.medicine_id
    WHERE sb.quantity > 0 AND sb.expiry_date <= CURRENT_DATE + INTERVAL '90 days'
    ORDER BY sb.expiry_date ASC
  `);
  return sendOk(req, res, { low_stock: lowStock.rows, near_expiry: nearExpiry.rows });
});

// FEFO Dispensing Engine (BR-03: earliest-expiring non-expired batch first; blocks expired batches)
router.post('/pharmacy/dispenses', authenticate, authorize('PHA'), async (req, res) => {
  const { patient_id = null, prescription_id = null, items = [] } = req.body || {};
  if (!items.length) return sendError(req, res, 422, 'validation_failed', 'At least one medicine item is required.');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const dispensedLines = [];
    let grandTotal = 0;

    for (const item of items) {
      const medRes = await client.query('SELECT * FROM medicines WHERE id = $1', [item.medicine_id]);
      const med = medRes.rows[0];
      if (!med) throw { status: 404, code: 'not_found', message: `Medicine ${item.medicine_id} not found.` };

      const batchesRes = await client.query(
        `SELECT * FROM stock_batches
         WHERE medicine_id = $1 AND quantity > 0 AND expiry_date > CURRENT_DATE
         ORDER BY expiry_date ASC FOR UPDATE`,
        [item.medicine_id]
      );
      const totalAvailable = batchesRes.rows.reduce((acc, b) => acc + b.quantity, 0);
      if (totalAvailable < item.quantity) {
        throw { status: 409, code: 'insufficient_stock', message: `Insufficient non-expired stock for ${med.name}. Available: ${totalAvailable}` };
      }

      let remaining = item.quantity;
      for (const batch of batchesRes.rows) {
        if (remaining <= 0) break;
        const take = Math.min(remaining, batch.quantity);
        await client.query('UPDATE stock_batches SET quantity = quantity - $1 WHERE id = $2', [take, batch.id]);
        const lineAmt = take * parseFloat(med.selling_price);
        grandTotal += lineAmt;
        dispensedLines.push({
          medicine_id: med.id,
          medicine_name: med.name,
          batch_id: batch.id,
          batch_no: batch.batch_no,
          expiry_date: batch.expiry_date,
          quantity: take,
          unit_price: parseFloat(med.selling_price).toFixed(2),
          amount: lineAmt.toFixed(2)
        });
        remaining -= take;
      }
    }

    const id = genId('dsp');
    await client.query(
      `INSERT INTO pharmacy_dispenses (id, branch_id, prescription_id, patient_id, pharmacist_id, items, total_amount)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [id, req.branchId, prescription_id, patient_id, req.user.id, JSON.stringify(dispensedLines), grandTotal.toFixed(2)]
    );
    await client.query('COMMIT');
    await writeAudit(req.user.id, 'fefo_dispense', 'pharmacy_dispense', id, { total: grandTotal.toFixed(2) });
    return sendOk(req, res, {
      id,
      status: 'dispensed',
      items: dispensedLines,
      revenue_category: 'medicine',
      total: { amount: grandTotal.toFixed(2), currency: 'USD' }
    }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return sendError(req, res, err.status, err.code, err.message);
    return sendError(req, res, 500, 'internal_error', err.message);
  } finally {
    client.release();
  }
});

export default router;
