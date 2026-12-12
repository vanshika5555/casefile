import { Router } from 'express';
import { Case } from '../models/Case.js';
import { User } from '../models/User.js';
import { AiLog } from '../models/AiLog.js';
import { dbState } from '../config/db.js';

/** public, anonymous totals for the "how it's built" page. Cached for a minute. */
const router = Router();
let cache = { at: 0, body: null };

router.get('/', async (_req, res) => {
  if (Date.now() - cache.at < 60_000 && cache.body) return res.json(cache.body);
  if (dbState() !== 'connected') return res.json({ ok: true, live: false });
  const [cases, solved, detectives, puzzles, questions] = await Promise.all([
    Case.estimatedDocumentCount(),
    Case.countDocuments({ status: 'solved' }),
    User.countDocuments({ guest: { $ne: true } }),
    User.aggregate([{ $group: { _id: null, n: { $sum: '$stats.puzzlesSolved' } } }]),
    AiLog.countDocuments({ kind: 'reply', ok: true }),
  ]);
  const body = { ok: true, live: true, cases, solved, detectives, puzzles: puzzles[0]?.n || 0, questions };
  cache = { at: Date.now(), body };
  res.json(body);
});

export default router;
