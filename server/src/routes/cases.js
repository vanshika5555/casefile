import { Router } from 'express';
import mongoose from 'mongoose';
import { Case, toPublicCase } from '../models/Case.js';
import { User } from '../models/User.js';
import { requireAuth, requireDb } from '../middleware/auth.js';
import { generateCase } from '../services/caseGenerator.js';
import { env } from '../config/env.js';
import { HttpError, notFound } from '../lib/httpError.js';

const router = Router();
router.use(requireDb, requireAuth);

const inFlight = new Set(); // one generation per player at a time

router.post('/', async (req, res) => {
  const owner = req.auth.userId;
  if (inFlight.has(owner)) throw new HttpError(429, 'A case is already being written for you.');

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const today = await Case.countDocuments({ owner, createdAt: { $gte: since } });
  if (today >= env.CASES_PER_DAY) throw new HttpError(429, `You've opened ${env.CASES_PER_DAY} cases today. The house needs rest — come back tomorrow.`);

  inFlight.add(owner);
  try {
    const { file, source, model } = await generateCase();
    const number = String(Math.floor(1000 + Math.random() * 9000));
    const doc = await Case.create({ owner, number, source, model, title: file.title, file });
    await User.updateOne({ _id: owner }, { $inc: { 'stats.casesPlayed': 1 } });
    res.status(201).json({ ok: true, case: toPublicCase(doc, file) });
  } finally {
    inFlight.delete(owner);
  }
});

router.get('/', async (req, res) => {
  const docs = await Case.find({ owner: req.auth.userId }).sort({ createdAt: -1 }).limit(50).select('+file').lean();
  res.json({
    ok: true,
    cases: docs.map((d) => ({
      id: String(d._id),
      number: d.number,
      title: d.title,
      status: d.status,
      source: d.source,
      createdAt: d.createdAt,
      victim: { name: d.file.victim.name, portraitId: d.file.victim.portraitId },
      setting: d.file.setting,
    })),
  });
});

router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('No such case');
  const doc = await Case.findOne({ _id: req.params.id, owner: req.auth.userId }).select('+file');
  if (!doc) throw notFound('No such case');
  res.json({ ok: true, case: toPublicCase(doc) });
});

export default router;
