import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function signAccess(user) {
  return jwt.sign({ sub: String(user._id), username: user.username }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TTL,
    issuer: 'casefile',
  });
}

export function verifyAccess(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: 'casefile' });
}

export function signRefresh(sessionId, userId) {
  return jwt.sign({ sid: String(sessionId), sub: String(userId), n: crypto.randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.REFRESH_DAYS}d`,
    issuer: 'casefile',
  });
}

export function verifyRefresh(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, { issuer: 'casefile' });
}
