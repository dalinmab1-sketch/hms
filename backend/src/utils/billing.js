import { genId } from '../db.js';

/**
 * Appends a billed service line to an open (draft) invoice for the patient/visit/admission,
 * creating a draft invoice automatically if none exists yet.
 */
export async function postChargeToInvoice(
  db,
  {
    branchId = 'brn_pp_main',
    patientId,
    visitId = null,
    admissionId = null,
    description,
    revenueCategory,
    quantity = 1,
    unitPrice
  }
) {
  const qty = Number(quantity) || 1;
  const price = Number(unitPrice) || 0;
  const lineAmount = Number((qty * price).toFixed(2));
  if (lineAmount <= 0 || !patientId) return null;

  let invRes;
  if (visitId) {
    invRes = await db.query(
      "SELECT * FROM invoices WHERE visit_id = $1 AND status = 'draft' ORDER BY created_at DESC LIMIT 1",
      [visitId]
    );
  } else if (admissionId) {
    invRes = await db.query(
      "SELECT * FROM invoices WHERE admission_id = $1 AND status = 'draft' ORDER BY created_at DESC LIMIT 1",
      [admissionId]
    );
  }
  if (!invRes || invRes.rows.length === 0) {
    invRes = await db.query(
      "SELECT * FROM invoices WHERE patient_id = $1 AND status = 'draft' ORDER BY created_at DESC LIMIT 1",
      [patientId]
    );
  }

  let invoice = invRes.rows[0];

  if (!invoice) {
    const newInvId = genId('inv');
    const created = await db.query(
      `INSERT INTO invoices (id, branch_id, patient_id, visit_id, admission_id, subtotal, discount, tax, total, insurance_portion, patient_portion, paid, balance, status, currency)
       VALUES ($1, $2, $3, $4, $5, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 'draft', 'USD')
       RETURNING *`,
      [newInvId, branchId, patientId, visitId, admissionId]
    );
    invoice = created.rows[0];
  }

  const itemId = genId('itm');
  await db.query(
    `INSERT INTO invoice_items (id, invoice_id, description, revenue_category, quantity, unit_price, amount)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [itemId, invoice.id, description, revenueCategory, qty, price.toFixed(2), lineAmount.toFixed(2)]
  );

  const sumRes = await db.query(
    'SELECT COALESCE(SUM(amount), 0)::numeric(12,2) AS subtotal FROM invoice_items WHERE invoice_id = $1',
    [invoice.id]
  );
  const patRes = await db.query('SELECT category FROM patients WHERE id = $1', [patientId]);
  const isInsured = patRes.rows[0]?.category === 'insured';

  const subtotal = parseFloat(sumRes.rows[0].subtotal);
  const discount = parseFloat(invoice.discount || 0);
  const tax = parseFloat(invoice.tax || 0);
  const total = Math.max(0, subtotal - discount + tax);
  const insurancePortion = isInsured ? Number((total * 0.7).toFixed(2)) : 0;
  const patientPortion = Number((total - insurancePortion).toFixed(2));
  const paid = parseFloat(invoice.paid || 0);
  const balance = Math.max(0, Number((patientPortion - paid).toFixed(2)));

  const updated = await db.query(
    `UPDATE invoices
     SET subtotal = $1, total = $2, insurance_portion = $3, patient_portion = $4, balance = $5
     WHERE id = $6 RETURNING *`,
    [
      subtotal.toFixed(2),
      total.toFixed(2),
      insurancePortion.toFixed(2),
      patientPortion.toFixed(2),
      balance.toFixed(2),
      invoice.id
    ]
  );

  return updated.rows[0];
}
