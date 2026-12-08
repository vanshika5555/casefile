import { Router } from 'express';
import { z } from 'zod';
import { Case } from '../models/Case.js';
import { requireAuth, requireDb } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError, notFound } from '../lib/httpError.js';
import { emitCase } from '../lib/realtime.js';
import { SQUAD_MAX } from './cases.js';

const router = Router();
router.use(requireDb, requireAuth);

const joinSchema = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/, 'Invite codes are 6 characters') });

/** join a friend's case with their invite code */
router.post('/join', validate(joinSchema), async (req, res) => {
  const me = req.auth.userId;
  const doc = await Case.findOne({ squadCode: req.body.code }).select('owner members status');
  if (!doc) throw notFound('No case with that code. Check it with your friend.');
  const id = String(doc._id);
  if (String(doc.owner) === me || doc.members.some((m) => String(m) === me)) return res.json({ ok: true, caseId: id, already: true });
  if (doc.status !== 'open') throw new HttpError(409, 'That case is already closed.');
  // atomic: only join while there is still room
  const { modifiedCount } = await Case.updateOne(
    { _id: doc._id, status: 'open', [`members.${SQUAD_MAX - 2}`]: { $exists: false } },
    { $addToSet: { members: me } }
  );
  if (!modifiedCount) {
    // a double-click may have already added us
    const now = await Case.exists({ _id: doc._id, members: me });
    if (now) return res.json({ ok: true, caseId: id, already: true });
    throw new HttpError(409, `That squad is full (${SQUAD_MAX} detectives).`);
  }
  emitCase(id, 'join', { by: req.auth.username });
  res.json({ ok: true, caseId: id });
});

export default router;
