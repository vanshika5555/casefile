import mongoose from 'mongoose';
import { verifyAccess } from '../lib/tokens.js';
import { unauthorized, HttpError } from '../lib/httpError.js';

export function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(unauthorized());
  try {
    const payload = verifyAccess(token);
    req.auth = { userId: payload.sub, username: payload.username };
    next();
  } catch (err) {
    next(unauthorized(err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token'));
  }
}

export function requireDb(_req, _res, next) {
  if (mongoose.connection.readyState !== 1) return next(new HttpError(503, 'Database not connected — set MONGO_URI'));
  next();
}
