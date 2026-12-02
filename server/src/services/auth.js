import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { Session } from '../models/Session.js';
import { signAccess, signRefresh, verifyRefresh, sha256 } from '../lib/tokens.js';
import { unauthorized, HttpError } from '../lib/httpError.js';

export const REFRESH_COOKIE = 'cf_rt';

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAMESITE,
  path: '/api/auth',
  maxAge: env.REFRESH_DAYS * 24 * 60 * 60 * 1000,
});

const meta = (req) => ({
  userAgent: String(req.get('user-agent') || '').slice(0, 200),
  ip: req.ip || '',
});

async function issue(user, req, family) {
  const session = new Session({
    user: user._id,
    family: family || crypto.randomUUID(),
    expiresAt: new Date(Date.now() + env.REFRESH_DAYS * 864e5),
    ...meta(req),
  });
  const refreshToken = signRefresh(session._id, user._id);
  session.tokenHash = sha256(refreshToken);
  await session.save();
  return { session, refreshToken, accessToken: signAccess(user) };
}

export function startSession(user, req) {
  return issue(user, req);
}

/** verify + rotate. Returns { userId, accessToken, refreshToken } or throws 401. */
export async function rotate(refreshToken, req, loadUser) {
  if (!refreshToken) throw unauthorized('No session');

  let payload;
  try {
    payload = verifyRefresh(refreshToken);
  } catch {
    throw unauthorized('Session expired');
  }

  const session = await Session.findById(payload.sid);
  if (!session || String(session.user) !== payload.sub) throw unauthorized('Session not found');

  // two tabs refreshing at the same moment: the loser just retries with the new cookie
  if (session.revokedAt && session.replacedBy && Date.now() - session.revokedAt.getTime() < 10_000) {
    throw new HttpError(401, 'Session rotated', { code: 'ROTATED' });
  }

  const reused = session.revokedAt || session.tokenHash !== sha256(refreshToken);
  if (reused) {
    // replay of an old token → assume theft, kill the whole chain
    await Session.updateMany({ family: session.family, revokedAt: null }, { revokedAt: new Date() });
    throw unauthorized('Session revoked');
  }
  if (session.expiresAt < new Date()) throw unauthorized('Session expired');

  const user = await loadUser(session.user);
  if (!user) throw unauthorized('Account not found');

  const next = await issue(user, req, session.family);
  session.revokedAt = new Date();
  session.replacedBy = next.session._id;
  session.lastUsedAt = new Date();
  await session.save();

  return { user, accessToken: next.accessToken, refreshToken: next.refreshToken };
}

export async function endSession(refreshToken) {
  if (!refreshToken) return;
  try {
    const { sid } = verifyRefresh(refreshToken);
    await Session.updateOne({ _id: sid, revokedAt: null }, { revokedAt: new Date() });
  } catch {
    /* already invalid — nothing to revoke */
  }
}

export function endAllSessions(userId) {
  return Session.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });
}
