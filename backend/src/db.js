import pg from 'pg';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

export function genId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export async function ensureSeedPasswords() {
  const { rows } = await pool.query("SELECT id, password_hash FROM users WHERE password_hash LIKE 'SEED:%'");
  for (const row of rows) {
    const plain = row.password_hash.slice(5);
    const hashed = await bcrypt.hash(plain, 10);
    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hashed, row.id]);
  }
}

export async function writeAudit(userId, action, entity, entityId, details = {}) {
  try {
    await pool.query(
      "INSERT INTO audit_logs (id, user_id, action, entity, entity_id, details) VALUES ($1,$2,$3,$4,$5,$6)",
      [genId('aud'), userId || null, action, entity, entityId || null, JSON.stringify(details)]
    );
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}
