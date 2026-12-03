import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool, writeAudit } from '../db.js';
import { authenticate, authorize, JWT_SECRET, sendError, sendOk } from '../middleware/auth.js';

const router = express.Router();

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
    return sendError(req, res, lock ? 423 : 401, lock ? 'account_locked' : 'unauthenticated',
      lock ? 'Account locked after 5 failed attempts.' : 'Invalid credentials.');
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
    user: { id: user.id, username: user.username, name: user.full_name, role: user.role_code, department: user.department, branch_id: user.branch_id }
  });
});

router.get('/me', authenticate, async (req, res) => {
  const { rows } = await pool.query('SELECT id, username, email, full_name, role_code, department, branch_id FROM users WHERE id = $1', [req.user.id]);
  return sendOk(req, res, rows[0]);
});

router.get('/users', authenticate, authorize('ADM', 'MGR'), async (req, res) => {
  const { rows } = await pool.query('SELECT id, username, email, full_name, role_code, department, is_active, is_locked, created_at FROM users ORDER BY created_at DESC');
  return sendOk(req, res, rows);
});

router.post('/users/:id/unlock', authenticate, authorize('ADM'), async (req, res) => {
  await pool.query('UPDATE users SET is_locked = FALSE, failed_logins = 0 WHERE id = $1', [req.params.id]);
  await writeAudit(req.user.id, 'unlock_user', 'user', req.params.id);
  return sendOk(req, res, { id: req.params.id, is_locked: false });
});

export default router;
