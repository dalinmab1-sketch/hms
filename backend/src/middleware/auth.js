import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

export function attachRequestId(req, res, next) {
  req.requestId = `req_${crypto.randomBytes(4).toString('hex')}`;
  res.setHeader('X-Request-Id', req.requestId);
  req.branchId = req.headers['x-branch-id'] || 'brn_pp_main';
  next();
}

export function sendOk(req, res, data, status = 200, extraMeta = {}) {
  return res.status(status).json({
    data,
    meta: { request_id: req.requestId, ...extraMeta }
  });
}

export function sendError(req, res, status, code, message, details = []) {
  return res.status(status).json({
    error: { code, message, details, request_id: req.requestId }
  });
}

export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return sendError(req, res, 401, 'unauthenticated', 'Missing or invalid Bearer token.');
  }
  try {
    const token = header.slice(7);
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return sendError(req, res, 401, 'unauthenticated', 'Token expired or invalid.');
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(req, res, 401, 'unauthenticated', 'Authentication required.');
    }
    if (allowedRoles.includes('ALL') || allowedRoles.includes(req.user.role)) {
      return next();
    }
    return sendError(
      req,
      res,
      403,
      'forbidden',
      `Role ${req.user.role} is not permitted for this action.`
    );
  };
}
