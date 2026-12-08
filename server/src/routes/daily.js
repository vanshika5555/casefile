import { Router } from 'express';
import { Case, toPublicCase } from '../models/Case.js';
import { requireAuth, requireDb } from '../middleware/auth.js';
import { dateKey, msUntilNextDay, getDaily } from '../services/daily.js';
import { HttpError } from '../lib/httpError.js';

const router = Router();
router.use(requireDb, requireAuth);

/** tonight's case: a teaser (no spoilers) + whether you've played it */
router.get('/', async (req, res) => {
  const date = dateKey();
  let daily;
  try {
    daily = await getDaily(date);
  } catch (err) {
    console.error('[daily] generation failed:', err.message);
    throw new HttpError(503, "Tonight's case is still being written. Try again in a minute.");
  }
  const f = daily.file;
  const [mine, players, solved] = await Promise.all([
    Case.findOne({ owner: req.auth.userId, daily: date }).select('status accusation.score').lean(),
    Case.countDocuments({ daily: date }),
    Case.countDocuments({ daily: date, status: 'solved' }),
  ]);
  res.json({
    ok: true,
    daily: {
      date,
      title: f.title,
      tagline: f.tagline,
      setting: f.setting,
      victim: { name: f.victim.name, portraitId: f.victim.portraitId, gender: f.victim.gender },
      players,
      solved,
      resetsInMs: msUntilNextDay(),
      mine: mine ? { id: String(mine._id), status: mine.status, score: mine.accusation?.score ?? null } : null,
    },
  });
});

/** start (or resume) your attempt at tonight's case — one per player per day */
router.post('/play', async (req, res) => {
  const date = dateKey();
  const owner = req.auth.userId;
  const existing = await Case.findOne({ owner, daily: date });
  if (existing) return res.json({ ok: true, caseId: String(existing._id), resumed: true });

  const daily = await getDaily(date);
  try {
    const doc = await Case.create({
      owner,
      daily: date,
      number: date.slice(5).replace('-', ''),
      source: daily.source,
      model: daily.model,
      title: daily.file.title,
      file: daily.file,
    });
    res.status(201).json({ ok: true, caseId: String(doc._id), resumed: false });
  } catch (err) {
    if (err.code !== 11000) throw err;
    const again = await Case.findOne({ owner, daily: date }); // double-click race
    res.json({ ok: true, caseId: String(again._id), resumed: true });
  }
});

export default router;
