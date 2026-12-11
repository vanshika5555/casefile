import { Router } from 'express';
import mongoose from 'mongoose';
import { Case } from '../models/Case.js';
import { User } from '../models/User.js';
import { requireDb } from '../middleware/auth.js';
import { notFound } from '../lib/httpError.js';
import { env } from '../config/env.js';
import { shareSummary, shareCardPng } from '../services/shareCard.js';

const router = Router();
router.use(requireDb);

/** a closed case, summarised without spoilers; anyone with the link may see it */
export async function loadShare(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await Case.findOne({ _id: id, status: { $ne: 'open' } }).select('+file').lean();
  if (!doc) return null;
  const owner = await User.findById(doc.owner).select('username displayName').lean();
  return shareSummary(doc, owner);
}

export const siteHost = () => {
  try {
    return new URL(env.CLIENT_URL).host;
  } catch {
    return 'casefile';
  }
};

router.get('/:id', async (req, res) => {
  const s = await loadShare(req.params.id);
  if (!s) throw notFound('This result is not available.');
  res.json({ ok: true, share: s });
});

router.get('/:id/card.png', async (req, res) => {
  const s = await loadShare(req.params.id);
  if (!s) throw notFound('This result is not available.');
  res.set('Content-Type', 'image/png').set('Cache-Control', 'public, max-age=86400').send(shareCardPng(s, req.get('host') || siteHost()));
});

export default router;
