import { Router } from 'express';
import { User } from '../models/User.js';
import { Case } from '../models/Case.js';
import { AiLog } from '../models/AiLog.js';
import { requireAuth, requireDb } from '../middleware/auth.js';
import { HttpError } from '../lib/httpError.js';
import { env } from '../config/env.js';
import { dateKey } from '../services/daily.js';

const router = Router();
router.use(requireDb, requireAuth, (req, _res, next) => {
  if (!env.ADMIN_USERNAMES.includes(String(req.auth.username).toLowerCase())) return next(new HttpError(403, 'Detectives only. This room is for the house.'));
  next();
});

const DAY = 864e5;
const pct = (n, d) => (d ? Math.round((n / d) * 100) : null);
const percentile = (arr, p) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};

/** the house at a glance: players, cases, AI health, puzzles */
router.get('/overview', async (_req, res) => {
  const now = Date.now();
  const since14 = new Date(now - 14 * DAY);
  const since7 = new Date(now - 7 * DAY);

  const [users, newUsers, active7, caseCounts, recentCases, logs, dailyPlayers] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: since7 } }),
    Case.distinct('owner', { updatedAt: { $gte: since7 } }).then((a) => a.length),
    Promise.all(['open', 'solved', 'failed'].map((s) => Case.countDocuments({ status: s }))),
    Case.find({ createdAt: { $gte: since14 } }).select('+locks createdAt status difficulty daily source members unlocked').lean(),
    AiLog.find({ at: { $gte: since7 } }).sort({ at: -1 }).limit(5000).lean(),
    Case.countDocuments({ daily: dateKey() }),
  ]);

  // cases opened and closed per day, last 14 days
  const days = Array.from({ length: 14 }, (_, i) => new Date(now - (13 - i) * DAY).toISOString().slice(0, 10));
  const perDay = days.map((d) => {
    const set = recentCases.filter((c) => new Date(c.createdAt).toISOString().slice(0, 10) === d);
    return { date: d, opened: set.length, solved: set.filter((c) => c.status === 'solved').length, failed: set.filter((c) => c.status === 'failed').length };
  });

  const closed = recentCases.filter((c) => c.status !== 'open');
  const byDifficulty = ['easy', 'normal', 'nightmare'].map((d) => {
    const set = closed.filter((c) => (c.difficulty || 'normal') === d);
    return { difficulty: d, closed: set.length, solveRate: pct(set.filter((c) => c.status === 'solved').length, set.length) };
  });

  const puzzles = {};
  for (const c of recentCases) {
    for (const [id, lock] of Object.entries(c.locks || {})) {
      const p = (puzzles[lock.type] ||= { type: lock.type, seen: 0, solved: 0, skipped: 0 });
      p.seen += 1;
      if (c.unlocked?.[id] === 'solved') p.solved += 1;
      if (c.unlocked?.[id] === 'skipped') p.skipped += 1;
    }
  }

  const ai = (kind) => {
    const rows = logs.filter((l) => l.kind === kind);
    const ok = rows.filter((l) => l.ok);
    const ms = ok.map((l) => l.ms);
    return {
      calls: rows.length,
      successRate: pct(ok.length, rows.length),
      avgMs: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : null,
      p95Ms: percentile(ms, 95),
      avgAttempts: kind === 'case' && ok.length ? +(ok.reduce((a, l) => a + l.attempts, 0) / ok.length).toFixed(2) : undefined,
    };
  };

  res.json({
    ok: true,
    players: { total: users, new7: newUsers, active7, dailyToday: dailyPlayers },
    cases: { open: caseCounts[0], solved: caseCounts[1], failed: caseCounts[2], squads14: recentCases.filter((c) => (c.members || []).length).length, demo14: recentCases.filter((c) => c.source === 'demo').length },
    perDay,
    byDifficulty,
    puzzles: Object.values(puzzles)
      .map((p) => ({ ...p, solveRate: pct(p.solved, p.solved + p.skipped), giveUpRate: pct(p.skipped, p.solved + p.skipped) }))
      .sort((a, b) => b.seen - a.seen),
    ai: { model: env.AI_MODEL, keySet: !!env.AI_API_KEY, cases: ai('case'), replies: ai('reply') },
    errors: logs.filter((l) => !l.ok).slice(0, 10).map((l) => ({ at: l.at, kind: l.kind, error: l.error })),
  });
});

export default router;
