import { Router } from 'express';
import mongoose from 'mongoose';
import { Case, toPublicCase, buildReveal, visibleClue, usableClueIds } from '../models/Case.js';
import { generateLocks, checkAnswer, hintFor } from '../services/locks.js';
import { earned, achievementById } from '../services/achievements.js';
import { scoreAccusation } from '../services/scoring.js';
import { DIFFICULTIES, DIFFICULTY_IDS, difficultyOf, MAX_HINTS, HINT_COST } from '../services/difficulty.js';
import { nextHint } from '../services/hints.js';
import { deductionOptions } from '../services/deduction.js';
import { emitCase } from '../lib/realtime.js';
import { User, avatarFor } from '../models/User.js';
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

const createSchema = z
  .object({
    difficulty: z.enum(DIFFICULTY_IDS).default('normal'),
    // a scene the player wants: plain words, no markup, short
    theme: z.string().trim().max(140, 'Keep the scene under 140 characters').regex(/^[^<>{}`]*$/, 'Plain words only').optional(),
  })
  .default({ difficulty: 'normal' });

router.post('/', validate(createSchema), async (req, res) => {
  const owner = req.auth.userId;
  const difficulty = req.body?.difficulty || 'normal';
  const theme = req.body?.theme ? req.body.theme.replace(/\s+/g, ' ') : null;
  if (inFlight.has(owner)) throw new HttpError(429, 'A case is already being written for you.');

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const today = await Case.countDocuments({ owner, createdAt: { $gte: since }, daily: null });
  const guest = String(req.auth.username || '').startsWith('guest_');
  const cap = guest ? env.GUEST_CASES_PER_DAY : env.CASES_PER_DAY;
  if (today >= cap) throw new HttpError(429, guest ? `Guests can open ${cap} cases a day. Save your account to keep playing.` : `You've opened ${cap} cases today. The house needs rest — come back tomorrow.`);

  inFlight.add(owner);
  try {
    const { file, source, model } = await generateCase({ suspectCount: DIFFICULTIES[difficulty].suspects, theme });
    const number = String(Math.floor(1000 + Math.random() * 9000));
    const doc = await Case.create({ owner, number, source, model, title: file.title, file, difficulty, theme: source === 'demo' ? null : theme });
    await User.updateOne({ _id: owner }, { $inc: { 'stats.casesPlayed': 1 } });
    res.status(201).json({ ok: true, case: toPublicCase(doc, file) });
  } finally {
    inFlight.delete(owner);
  }
});

router.get('/', async (req, res) => {
  const me = req.auth.userId;
  const docs = await Case.find({ $or: [{ owner: me }, { members: me }] }).sort({ createdAt: -1 }).limit(50).select('+file').lean();
  res.json({
    ok: true,
    cases: docs.map((d) => ({
      id: String(d._id),
      number: d.number,
      title: d.title,
      status: d.status,
      source: d.source,
      daily: d.daily || null,
      difficulty: d.difficulty || 'normal',
      squad: (d.members || []).length > 0,
      host: String(d.owner) === me,
      createdAt: d.createdAt,
      victim: { name: d.file.victim.name, portraitId: d.file.victim.portraitId },
      setting: d.file.setting,
    })),
  });
});

async function loadCase(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('No such case');
  const me = req.auth.userId;
  const doc = await Case.findOne({ _id: req.params.id, $or: [{ owner: me }, { members: me }] }).select('+file +locks');
  if (!doc) throw notFound('No such case');
  doc.isHost = String(doc.owner) === me;
  // cases created before puzzles existed get their locks on first open
  if (!doc.locks) {
    doc.locks = generateLocks(doc.daily ? `daily-${doc.daily}` : doc._id, doc.file, difficultyOf(doc).lockDelta, doc.difficulty || 'normal');
    await Case.updateOne({ _id: doc._id }, { $set: { locks: doc.locks } });
  }
  doc.unlocked ||= {};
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
    return { ...s, interrogation: { asked, questionsLeft: Math.max(0, difficultyOf(doc).questions - asked), stress, mood: moodFor(stress) } };
  });
  pub.notes = its.flatMap((it) => notesFor(doc.file, it));
  pub.isHost = doc.isHost;
  pub.squadCode = doc.isHost ? doc.squadCode : null;
  pub.squadMembers = await squadMembers(doc);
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
  const pub = publicInterrogation(doc.file, it, difficultyOf(doc).questions);
  if (!it) pub.messages = [{ role: 'suspect', text: suspect.opening, mood: 'calm' }];
  res.json({ ok: true, interrogation: { ...pub, suspectId: suspect.id } });
});

const askSchema = z
  .object({ question: z.string().trim().max(400, 'Keep it under 400 characters').optional().default(''), evidenceId: z.string().max(10).optional() })
  .refine((b) => b.evidenceId || b.question.length >= 2, { message: 'Ask something', path: ['question'] });
const asking = new Set();

router.post('/:id/suspects/:sid/ask', validate(askSchema), async (req, res) => {
  const doc = await loadCase(req);
  if (doc.status !== 'open') throw new HttpError(409, 'This case is closed.');
  const suspect = findSuspect(doc, req.params.sid);
  const key = `${doc._id}:${suspect.id}`;
  if (asking.has(key)) throw new HttpError(429, 'Let them answer first.');
  asking.add(key);
  try {
    let evidence = null;
    if (req.body.evidenceId) {
      if (!usableClueIds(doc).has(req.body.evidenceId)) throw new HttpError(400, 'You can only show evidence you have found and unlocked.');
      evidence = doc.file.clues.find((c) => c.id === req.body.evidenceId);
    }
    const question = evidence ? `*lays “${evidence.title}” on the table* ${req.body.question || 'Explain this.'}` : req.body.question;
    const result = await ask({ caseDoc: doc, owner: doc.owner, suspect, question, limit: difficultyOf(doc).questions, by: req.auth.username, evidence });
    emitCase(doc._id, 'ask', { by: req.auth.username, suspectId: suspect.id, suspect: suspect.name });
    res.json({ ok: true, interrogation: { ...result, suspectId: suspect.id } });
  } finally {
    asking.delete(key);
  }
});

export default router;

// ── Phase 4: search · board · accuse ─────────────────────────

router.post('/:id/rooms/:roomId/search', async (req, res) => {
  const doc = await loadCase(req);
  if (doc.status !== 'open') throw new HttpError(409, 'This case is closed.');
  const roomId = String(req.params.roomId);
  const rooms = new Set([doc.file.victim.foundIn, ...doc.file.clues.map((c) => c.roomId)]);
  if (!rooms.has(roomId)) throw notFound('No such room in this house');

  const firstTime = !doc.searchedRooms.includes(roomId);
  if (firstTime) await Case.updateOne({ _id: doc._id }, { $addToSet: { searchedRooms: roomId } });
  if (firstTime) doc.searchedRooms.push(roomId);
  const found = doc.file.clues.filter((c) => c.roomId === roomId).map((c) => visibleClue(doc, c));
  if (firstTime) emitCase(doc._id, 'search', { by: req.auth.username, roomId, found: found.length });
  res.json({ ok: true, roomId, firstTime, clues: found });
});

const boardSchema = z.object({ pinned: z.array(z.string().max(10)).max(12) });
router.put('/:id/board', validate(boardSchema), async (req, res) => {
  const doc = await loadCase(req);
  const visible = usableClueIds(doc);
  const pinned = [...new Set(req.body.pinned)].filter((id) => visible.has(id));
  // atomic set — rapid pin/unpin clicks can't conflict
  await Case.updateOne({ _id: doc._id }, { $set: { pinned } });
  emitCase(doc._id, 'pin', { by: req.auth.username, pinned });
  res.json({ ok: true, pinned });
});

const linksSchema = z.object({
  links: z.array(z.object({ clue: z.string().max(10), suspect: z.string().max(10) })).max(40),
});
/** red strings: which clue the detective ties to which suspect */
router.put('/:id/links', validate(linksSchema), async (req, res) => {
  const doc = await loadCase(req);
  const visible = usableClueIds(doc);
  const suspects = new Set(doc.file.suspects.map((s) => s.id));
  const seen = new Set();
  const links = req.body.links.filter((l) => {
    const k = `${l.clue}>${l.suspect}`;
    if (seen.has(k) || !visible.has(l.clue) || !suspects.has(l.suspect)) return false;
    seen.add(k);
    return true;
  });
  await Case.updateOne({ _id: doc._id }, { $set: { links } });
  emitCase(doc._id, 'links', { by: req.auth.username, links });
  res.json({ ok: true, links });
});

const accuseSchema = z.object({
  suspectId: z.string().min(1).max(10),
  evidence: z.array(z.string().max(10)).min(1, 'Back your accusation with at least one clue').max(3, 'Pick your 3 strongest clues'),
  weapon: z.string().max(4).optional(),
  motive: z.string().max(4).optional(),
});

router.post('/:id/accuse', validate(accuseSchema), async (req, res) => {
  const doc = await loadCase(req);
  if (doc.status !== 'open') throw new HttpError(409, 'You have already made your accusation.');
  if (!doc.isHost) throw new HttpError(403, 'Only the host can name the killer. Cast your vote instead.');
  const { suspectId, evidence, weapon, motive } = req.body;
  const options = deductionOptions(doc.daily ? `daily-${doc.daily}` : doc._id, doc.file);
  if (!doc.file.suspects.some((s) => s.id === suspectId)) throw notFound('No such suspect');
  const visible = usableClueIds(doc);
  const cited = [...new Set(evidence)].filter((id) => visible.has(id));
  if (!cited.length) throw new HttpError(400, 'You can only cite evidence you have found.');

  const its = await Interrogation.find({ case: doc._id }).select('messages.role').lean();
  const questionsAsked = its.reduce((n, it) => n + it.messages.filter((m) => m.role === 'detective').length, 0);
  const via = Object.values(doc.unlocked || {});
  const result = scoreAccusation(doc.file, { suspectId, evidence: cited }, {
    questionsAsked,
    roomsSearched: doc.searchedRooms.length,
    puzzlesSolved: via.filter((v) => v === 'solved').length,
    puzzlesSkipped: via.filter((v) => v === 'skipped').length,
    hintsUsed: doc.hints?.length || 0,
    puzzleHints: doc.lockHints?.length || 0,
    weaponRight: weapon === options.answer.weapon,
    motiveRight: motive === options.answer.motive,
  }, difficultyOf(doc));

  // atomic: only the first accusation wins, even if two requests race
  const status = result.correct ? 'solved' : 'failed';
  const accusation = { suspectId, evidence: cited, weapon: weapon || null, motive: motive || null, ...result, at: new Date() };
  const { modifiedCount } = await Case.updateOne({ _id: doc._id, status: 'open' }, { $set: { status, accusation } });
  if (!modifiedCount) throw new HttpError(409, 'You have already made your accusation.');
  doc.status = status;
  doc.accusation = accusation;
  const updated = doc;

  const killer = doc.file.truth.killerId;
  const citedClues = cited.map((id) => doc.file.clues.find((c) => c.id === id)).filter(Boolean);
  const ctx = {
    correct: result.correct,
    score: result.score,
    strongEvidence: citedClues.filter((c) => c.pointsTo === killer && !c.redHerring).length,
    herrings: citedClues.filter((c) => c.redHerring).length,
    skipped: via.filter((v) => v === 'skipped').length,
    questionsAsked,
    minutesTaken: (Date.now() - new Date(doc.createdAt).getTime()) / 60000,
    daily: !!doc.daily,
  };
  // every detective in the squad shares the result
  const team = [String(doc.owner), ...(doc.members || []).map(String)];
  let newAchievements = [];
  for (const uid of team) {
    const gained = await creditDetective(uid, doc, result, ctx);
    if (uid === req.auth.userId) newAchievements = gained;
  }
  emitCase(doc._id, 'closed', { by: req.auth.username, correct: result.correct });

  res.json({
    ok: true,
    case: toPublicCase(updated),
    reveal: buildReveal(updated, updated.file),
    newAchievements: newAchievements.map(achievementById),
  });
});


/** apply an accusation result to one detective's stats and achievements */
async function creditDetective(userId, doc, result, ctx) {
  const user = await User.findById(userId);
  if (!user) return [];
  const st = user.stats;
  if (result.correct) {
    st.casesSolved += 1;
    st.currentStreak = (st.currentStreak || 0) + 1;
    st.bestStreak = Math.max(st.bestStreak || 0, st.currentStreak);
    st.totalScore = (st.totalScore || 0) + result.score;
  } else {
    st.wrongAccusations += 1;
    st.currentStreak = 0;
  }
  if (doc.daily) {
    const prev = new Date(`${doc.daily}T12:00:00Z`);
    prev.setUTCDate(prev.getUTCDate() - 1);
    const yesterday = prev.toISOString().slice(0, 10);
    if (result.correct) {
      st.dailySolved = (st.dailySolved || 0) + 1;
      st.dailyStreak = st.lastDailyDate === yesterday ? (st.dailyStreak || 0) + 1 : 1;
    } else {
      st.dailyStreak = 0;
    }
    st.lastDailyDate = doc.daily;
  }
  const gained = earned(user, ctx);
  gained.forEach((id) => user.achievements.push({ id, at: new Date() }));
  await user.save();
  return gained;
}

async function squadMembers(doc) {
  const ids = [doc.owner, ...(doc.members || [])];
  const users = await User.find({ _id: { $in: ids } }).select('username displayName avatar').lean();
  return ids
    .map((id) => users.find((u) => String(u._id) === String(id)))
    .filter(Boolean)
    .map((u) => ({ id: String(u._id), username: u.username, displayName: u.displayName, avatar: avatarFor(u), host: String(u._id) === String(doc.owner) }));
}

// ── squad mode ───────────────────────────────────────────────
export const SQUAD_MAX = 4;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

router.post('/:id/squad', async (req, res) => {
  const doc = await loadCase(req);
  if (!doc.isHost) throw new HttpError(403, 'Only the host can invite.');
  if (doc.daily) throw new HttpError(400, "Tonight's case is a solo case. Open a private case to play with friends.");
  if (doc.status !== 'open') throw new HttpError(409, 'This case is closed.');
  if (doc.squadCode) return res.json({ ok: true, code: doc.squadCode });
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    try {
      const { modifiedCount } = await Case.updateOne({ _id: doc._id, squadCode: null }, { $set: { squadCode: code } });
      if (modifiedCount) return res.json({ ok: true, code });
      const fresh = await Case.findById(doc._id).select('squadCode').lean();
      return res.json({ ok: true, code: fresh.squadCode });
    } catch (err) {
      if (err.code !== 11000) throw err; // code collision: try another
    }
  }
  throw new HttpError(500, 'Could not make an invite code. Try again.');
});

const voteSchema = z.object({ suspectId: z.string().max(10).nullable() });
router.post('/:id/vote', validate(voteSchema), async (req, res) => {
  const doc = await loadCase(req);
  if (doc.status !== 'open') throw new HttpError(409, 'This case is closed.');
  const { suspectId } = req.body;
  if (suspectId && !doc.file.suspects.some((s) => s.id === suspectId)) throw notFound('No such suspect');
  const key = `votes.${req.auth.userId}`;
  await Case.updateOne({ _id: doc._id }, suspectId ? { $set: { [key]: suspectId } } : { $unset: { [key]: '' } });
  const votes = { ...(doc.votes || {}) };
  if (suspectId) votes[req.auth.userId] = suspectId;
  else delete votes[req.auth.userId];
  emitCase(doc._id, 'vote', { by: req.auth.username, votes });
  res.json({ ok: true, votes });
});

router.post('/:id/squad/leave', async (req, res) => {
  const doc = await loadCase(req);
  if (doc.isHost) throw new HttpError(400, 'The host cannot leave their own case.');
  await Case.updateOne({ _id: doc._id }, { $pull: { members: doc.members.find((m) => String(m) === req.auth.userId) }, $unset: { [`votes.${req.auth.userId}`]: '' } });
  emitCase(doc._id, 'leave', { by: req.auth.username });
  res.json({ ok: true });
});

// ── hunches ──────────────────────────────────────────────────
router.post('/:id/hint', async (req, res) => {
  const doc = await loadCase(req);
  if (doc.status !== 'open') throw new HttpError(409, 'This case is closed.');
  const used = doc.hints?.length || 0;
  if (used >= MAX_HINTS) throw new HttpError(429, "You've used every hunch you have. Trust the evidence.");
  const h = nextHint(doc);
  const hint = { level: h.level, kind: h.kind, text: h.text, at: new Date() };
  // atomic: the hint lands only if nobody else added one in between
  const { modifiedCount } = await Case.updateOne({ _id: doc._id, status: 'open', hints: { $size: used } }, { $push: { hints: hint } });
  if (!modifiedCount) throw new HttpError(409, 'Take a breath. One hunch at a time.');
  emitCase(doc._id, 'hint', { by: req.auth.username });
  res.json({ ok: true, hint: { level: hint.level, text: hint.text }, hintsLeft: MAX_HINTS - used - 1, cost: HINT_COST });
});

// ── puzzles ──────────────────────────────────────────────────
const unlockSchema = z.object({ answer: z.string().max(40).optional(), skip: z.boolean().optional() });
const attempts = new Map(); // `${case}:${clue}` → timestamps of wrong answers

/** one hint per puzzle, −25 points; asking again is free and returns the same hint */
router.post('/:id/clues/:clueId/hint', async (req, res) => {
  const doc = await loadCase(req);
  if (doc.status !== 'open') throw new HttpError(409, 'This case is closed.');
  const clue = doc.file.clues.find((c) => c.id === req.params.clueId);
  const lock = doc.locks?.[req.params.clueId];
  if (!clue || !lock) throw notFound('No such locked exhibit');
  if (doc.unlocked?.[clue.id]) throw new HttpError(409, 'Already open.');
  const first = !(doc.lockHints || []).includes(clue.id);
  if (first) await Case.updateOne({ _id: doc._id }, { $addToSet: { lockHints: clue.id } });
  res.json({ ok: true, hint: hintFor(lock, clue), charged: first, cost: 25 });
});

router.post('/:id/clues/:clueId/unlock', validate(unlockSchema), async (req, res) => {
  const doc = await loadCase(req);
  if (doc.status !== 'open') throw new HttpError(409, 'This case is closed.');
  const clue = doc.file.clues.find((c) => c.id === req.params.clueId);
  if (!clue || !doc.searchedRooms.includes(clue.roomId)) throw notFound('You have not found that yet.');
  const lock = doc.locks[clue.id];
  if (!lock || doc.unlocked[clue.id]) return res.json({ ok: true, solved: true, clue: visibleClue(doc, clue) });

  const key = `${doc._id}:${clue.id}`;
  const recent = (attempts.get(key) || []).filter((t) => Date.now() - t < 60_000);
  if (!req.body.skip && recent.length >= 12) throw new HttpError(429, 'Your hands are shaking. Wait a moment before trying again.');

  let via = null;
  if (req.body.skip) via = 'skipped';
  else if (checkAnswer(lock, req.body.answer ?? '')) via = 'solved';
  else {
    attempts.set(key, [...recent, Date.now()]);
    return res.json({ ok: true, solved: false });
  }

  await Case.updateOne({ _id: doc._id }, { $set: { [`unlocked.${clue.id}`]: via } });
  if (via === 'solved') await User.updateOne({ _id: req.auth.userId }, { $inc: { 'stats.puzzlesSolved': 1 } });
  doc.unlocked[clue.id] = via;
  attempts.delete(key);
  emitCase(doc._id, 'unlock', { by: req.auth.username, clueId: clue.id, via });
  res.json({ ok: true, solved: true, via, clue: visibleClue(doc, clue) });
});
