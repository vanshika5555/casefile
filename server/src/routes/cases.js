import { Router } from 'express';
import mongoose from 'mongoose';
import { Case, toPublicCase } from '../models/Case.js';
import { User } from '../models/User.js';
import { requireAuth, requireDb } from '../middleware/auth.js';
import { generateCase } from '../services/caseGenerator.js';
import { env } from '../config/env.js';
import { HttpError, notFound } from '../lib/httpError.js';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { Interrogation, moodFor } from '../models/Interrogation.js';
import { ask, publicInterrogation, notesFor } from '../services/interrogation.js';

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

async function loadCase(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('No such case');
  const doc = await Case.findOne({ _id: req.params.id, owner: req.auth.userId }).select('+file');
  if (!doc) throw notFound('No such case');
  return doc;
}

router.get('/:id', async (req, res) => {
  const doc = await loadCase(req);
  const its = await Interrogation.find({ case: doc._id }).lean();
  const pub = toPublicCase(doc);
  pub.suspects = pub.suspects.map((s) => {
    const it = its.find((x) => x.suspectId === s.id);
    const asked = it ? it.messages.filter((m) => m.role === 'detective').length : 0;
    const stress = it?.stress ?? 10;
    return { ...s, interrogation: { asked, questionsLeft: Math.max(0, env.QUESTIONS_PER_SUSPECT - asked), stress, mood: moodFor(stress) } };
  });
  pub.notes = its.flatMap((it) => notesFor(doc.file, it));
  res.json({ ok: true, case: pub });
});

function findSuspect(doc, sid) {
  const s = doc.file.suspects.find((x) => x.id === sid);
  if (!s) throw notFound('No such suspect');
  return s;
}

router.get('/:id/suspects/:sid', async (req, res) => {
  const doc = await loadCase(req);
  const suspect = findSuspect(doc, req.params.sid);
  const it = await Interrogation.findOne({ case: doc._id, suspectId: suspect.id });
  const pub = publicInterrogation(doc.file, it);
  if (!it) pub.messages = [{ role: 'suspect', text: suspect.opening, mood: 'calm' }];
  res.json({ ok: true, interrogation: { ...pub, suspectId: suspect.id } });
});

const askSchema = z.object({ question: z.string().trim().min(2, 'Ask something').max(400, 'Keep it under 400 characters') });
const asking = new Set();

router.post('/:id/suspects/:sid/ask', validate(askSchema), async (req, res) => {
  const doc = await loadCase(req);
  if (doc.status !== 'open') throw new HttpError(409, 'This case is closed.');
  const suspect = findSuspect(doc, req.params.sid);
  const key = `${doc._id}:${suspect.id}`;
  if (asking.has(key)) throw new HttpError(429, 'Let them answer first.');
  asking.add(key);
  try {
    const result = await ask({ caseDoc: doc, owner: req.auth.userId, suspect, question: req.body.question });
    res.json({ ok: true, interrogation: { ...result, suspectId: suspect.id } });
  } finally {
    asking.delete(key);
  }
});

export default router;
