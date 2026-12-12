import { Router } from 'express';
import { env } from '../config/env.js';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { User, AVATAR_VARIANTS, AVATAR_TINTS, AVATAR_PORTRAITS } from '../models/User.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireDb } from '../middleware/auth.js';
import { conflict, unauthorized } from '../lib/httpError.js';
import { REFRESH_COOKIE, cookieOptions, startSession, rotate, endSession, endAllSessions } from '../services/auth.js';

const router = Router();
router.use(requireDb);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { ok: false, error: 'Too many attempts. Wait a few minutes.' },
  skip: () => process.env.NODE_ENV === 'test',
});

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, '3–20 characters: letters, numbers, underscore'),
  email: z.email('Enter a valid email').trim().toLowerCase(),
  password: z.string().min(8, 'At least 8 characters').max(72, 'At most 72 characters'),
  displayName: z.string().trim().min(2, 'At least 2 characters').max(30).optional(),
  avatar: z.object({ variant: z.enum(AVATAR_VARIANTS), tint: z.enum(AVATAR_TINTS), portrait: z.enum([...AVATAR_PORTRAITS, 'none']).nullable().optional() }).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(1, 'Enter your email or username'),
  password: z.string().min(1, 'Enter your password'),
});

// compare against this when the user doesn't exist, so timing doesn't leak which accounts exist
const DUMMY_HASH = bcrypt.hashSync('casefile-dummy-password', 12);

/** what a signed-in player sees about themselves */
const selfView = (user) => ({ ...user.toJSON(), following: undefined, isAdmin: env.ADMIN_USERNAMES.includes(user.username) });

function sendSession(res, status, { user, accessToken, refreshToken }) {
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
  res.status(status).json({ ok: true, user: selfView(user), accessToken });
}

router.post('/register', limiter, validate(registerSchema), async (req, res) => {
  const { username, email, password, displayName, avatar } = req.body;

  const taken = await User.findOne({ $or: [{ username }, { email }] }).select('username email').lean();
  if (taken) {
    const fields = {};
    if (taken.username === username) fields.username = 'That name is already in the guest book';
    if (taken.email === email) fields.email = 'An account with this email exists';
    throw conflict('Already registered', { fields });
  }

  const user = await User.create({
    username,
    email,
    displayName: displayName || username,
    passwordHash: await bcrypt.hash(password, 12),
    avatar,
    lastLoginAt: new Date(),
  });
  const { accessToken, refreshToken } = await startSession(user, req);
  sendSession(res, 201, { user, accessToken, refreshToken });
});

router.post('/login', limiter, validate(loginSchema), async (req, res) => {
  const { identifier, password } = req.body;
  const user = await User.findOne(identifier.includes('@') ? { email: identifier } : { username: identifier }).select('+passwordHash');

  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Wrong email/username or password');

  user.lastLoginAt = new Date();
  await user.save();
  const { accessToken, refreshToken } = await startSession(user, req);
  sendSession(res, 200, { user, accessToken, refreshToken });
});

router.post('/refresh', async (req, res) => {
  // no cookie at all = simply signed out; answer quietly instead of with a 401 on every visit
  if (!req.cookies[REFRESH_COOKIE]) return res.json({ ok: true, accessToken: null, user: null });
  try {
    const result = await rotate(req.cookies[REFRESH_COOKIE], req, (id) => User.findById(id));
    sendSession(res, 200, result);
  } catch (err) {
    if (err.details?.code !== 'ROTATED') res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });
    throw err;
  }
});

router.post('/logout', async (req, res) => {
  await endSession(req.cookies[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });
  res.json({ ok: true });
});

router.post('/logout-all', requireAuth, async (req, res) => {
  await endAllSessions(req.auth.userId);
  res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.auth.userId);
  if (!user) throw unauthorized('Account not found');
  res.json({ ok: true, user: selfView(user) });
});

export default router;
