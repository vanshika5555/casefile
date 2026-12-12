import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../lib/httpError.js';
import { DEMO_CASE } from '../services/ai/demoCase.js';
import { generateLocks, publicLock, checkAnswer, hintFor, PUZZLE_TYPES, LEVELS } from '../services/locks.js';

/**
 * The training room: any mini-game, any difficulty, no case and no score.
 * Stateless — a puzzle is rebuilt from (type, level, seed) on every call, so the
 * answer never leaves the server and nothing is stored.
 */
const router = Router();
const LEVEL_IDS = Object.keys(LEVELS);
const seedRe = /^[a-z0-9]{1,16}$/;

function build(type, level, seed) {
  if (!PUZZLE_TYPES.includes(type)) throw new HttpError(404, 'No such game.');
  const locks = generateLocks(`practice-${type}-${level}-${seed}`, DEMO_CASE, 0, level, { only: type });
  const [clueId, lock] = Object.entries(locks)[0];
  return { lock, clue: DEMO_CASE.clues.find((c) => c.id === clueId) };
}

router.get('/', (req, res) => res.json({ ok: true, types: PUZZLE_TYPES, levels: LEVEL_IDS }));

router.get('/:type', (req, res) => {
  const level = LEVEL_IDS.includes(req.query.level) ? req.query.level : 'normal';
  const seed = seedRe.test(req.query.seed || '') ? req.query.seed : Math.random().toString(36).slice(2, 10);
  const { lock, clue } = build(req.params.type, level, seed);
  res.json({ ok: true, type: req.params.type, level, seed, roomId: clue.roomId, lock: publicLock(lock) });
});

const body = z.object({ level: z.enum(LEVEL_IDS), seed: z.string().regex(seedRe), answer: z.string().max(40).optional() });

router.post('/:type/check', validate(body), (req, res) => {
  const { lock } = build(req.params.type, req.body.level, req.body.seed);
  res.json({ ok: true, solved: checkAnswer(lock, req.body.answer ?? '') });
});

router.post('/:type/hint', validate(body), (req, res) => {
  const { lock, clue } = build(req.params.type, req.body.level, req.body.seed);
  res.json({ ok: true, hint: hintFor(lock, clue) });
});

export default router;
