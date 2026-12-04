import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool, genId, writeAudit } from '../db.js';
import { authenticate, authorize, JWT_SECRET, sendError, sendOk } from '../middleware/auth.js';

const router = express.Router();
const VALID_ROLES = ['ADM', 'DOC', 'NUR', 'REC', 'PHA', 'LAB', 'CSH', 'ACC', 'MGR'];

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return sendError(req, res, 422, 'validation_failed', 'Username and password are required.');
  }
  const { rows } = await pool.query('SELECT * FROM users WHERE username = $1 OR email = $1', [username]);
  const user = rows[0];
  if (!user || !user.is_active) {
    await writeAudit(null, 'login_failed', 'auth', username);
    return sendError(req, res, 401, 'unauthenticated', 'Invalid credentials.');
  }
  if (user.is_locked) {
    return sendError(req, res, 423, 'account_locked', 'Account locked after 5 failed logins. Contact administrator.');
  }
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const nextFails = user.failed_logins + 1;
    const lock = nextFails >= 5;
    await pool.query('UPDATE users SET failed_logins = $1, is_locked = $2 WHERE id = $3', [nextFails, lock, user.id]);
    await writeAudit(user.id, 'login_failed', 'auth', user.id, { attempts: nextFails });
    return sendError(
      req,
      res,
      lock ? 423 : 401,
      lock ? 'account_locked' : 'unauthenticated',
      lock ? 'Account locked after 5 failed attempts.' : 'Invalid credentials.'
    );
  }
  await pool.query('UPDATE users SET failed_logins = 0 WHERE id = $1', [user.id]);
  const accessToken = jwt.sign(
    { id: user.id, name: user.full_name, role: user.role_code, branch_id: user.branch_id },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
  await writeAudit(user.id, 'login_success', 'auth', user.id);
  return sendOk(req, res, {
    access_token: accessToken,
    expires_in: 28800,
    user: {
      id: user.id,
      username: user.username,
      name: user.full_name,
      role: user.role_code,
      department: user.department,
      branch_id: user.branch_id
    }
  });
});

router.get('/me', authenticate, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, username, email, full_name, role_code, department, branch_id FROM users WHERE id = $1',
    [req.user.id]
  );
  return sendOk(req, res, rows[0]);
});

router.get('/users', authenticate, authorize('ADM', 'MGR'), async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, username, email, full_name, role_code, department, branch_id, is_active, is_locked, created_at FROM users ORDER BY created_at DESC'
  );
  return sendOk(req, res, rows);
});

router.post('/users', authenticate, authorize('ADM'), async (req, res) => {
  const { username, email, full_name, password, role_code, department = 'General', branch_id = 'brn_pp_main' } = req.body || {};
  if (!username || !full_name || !password || !VALID_ROLES.includes(role_code)) {
    return sendError(req, res, 422, 'validation_failed', 'username, full_name, password, and valid role_code are required.');
  }
  const dup = await pool.query('SELECT id FROM users WHERE username = $1 OR (email IS NOT NULL AND email = $2)', [username, email || '']);
  if (dup.rows.length > 0) {
    return sendError(req, res, 409, 'conflict', 'Username or email already exists.');
  }
  const id = genId('usr');
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (id, username, email, full_name, password_hash, role_code, department, branch_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING id, username, email, full_name, role_code, department, branch_id, is_active, is_locked, created_at`,
    [id, username, email || `${username}@hms.local`, full_name, passwordHash, role_code, department, branch_id]
  );
  await writeAudit(req.user.id, 'create_user', 'user', id, { username, role_code });
  return sendOk(req, res, rows[0], 201);
});

router.patch('/users/:id', authenticate, authorize('ADM'), async (req, res) => {
  const { full_name, role_code, department, is_active } = req.body || {};
  if (role_code && !VALID_ROLES.includes(role_code)) {
    return sendError(req, res, 422, 'validation_failed', 'Invalid role_code.');
  }
  const { rows } = await pool.query(
    `UPDATE users
     SET full_name = COALESCE($1, full_name),
         role_code = COALESCE($2, role_code),
         department = COALESCE($3, department),
         is_active = COALESCE($4, is_active)
     WHERE id = $5
     RETURNING id, username, email, full_name, role_code, department, branch_id, is_active, is_locked`,
    [full_name || null, role_code || null, department || null, typeof is_active === 'boolean' ? is_active : null, req.params.id]
  );
  if (!rows[0]) return sendError(req, res, 404, 'not_found', 'User not found.');
  await writeAudit(req.user.id, 'update_user', 'user', req.params.id, { role_code, is_active });
  return sendOk(req, res, rows[0]);
});

router.post('/users/:id/deactivate', authenticate, authorize('ADM'), async (req, res) => {
  await pool.query('UPDATE users SET is_active = FALSE WHERE id = $1', [req.params.id]);
  await writeAudit(req.user.id, 'deactivate_user', 'user', req.params.id);
  return sendOk(req, res, { id: req.params.id, is_active: false });
});

router.post('/users/:id/unlock', authenticate, authorize('ADM'), async (req, res) => {
  await pool.query('UPDATE users SET is_locked = FALSE, failed_logins = 0 WHERE id = $1', [req.params.id]);
  await writeAudit(req.user.id, 'unlock_user', 'user', req.params.id);
  return sendOk(req, res, { id: req.params.id, is_locked: false });
});

export default router;
