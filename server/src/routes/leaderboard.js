import { Router } from 'express';
import { Case } from '../models/Case.js';
import { User, avatarFor, rankFor } from '../models/User.js';
import { requireAuth, requireDb } from '../middleware/auth.js';
import { dateKey } from '../services/daily.js';
import { badRequest } from '../lib/httpError.js';

const router = Router();
router.use(requireDb, requireAuth);

/** ?scope=friends limits a board to you and the detectives you follow */
async function circle(req) {
  if (req.query.scope !== 'friends') return null;
  const me = await User.findById(req.auth.userId).select('following').lean();
  return [req.auth.userId, ...(me?.following || []).map(String)];
}

const person = (u) => u && { username: u.username, displayName: u.displayName, avatar: avatarFor(u) };

/** tonight (or any past day): best score first, then fastest accusation */
router.get('/daily', async (req, res) => {
  const date = req.query.date ? String(req.query.date) : dateKey();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw badRequest('Bad date');

  const ids = await circle(req);
  const who = ids ? { owner: { $in: ids } } : {};
  const docs = await Case.find({ daily: date, status: { $in: ['solved', 'failed'] }, ...who })
    .select('owner accusation createdAt status')
    .sort({ 'accusation.score': -1, 'accusation.at': 1 })
    .limit(100)
    .populate('owner', 'username displayName avatar guest')
    .lean();

  // guests play the daily case but stay off the board
  const rows = docs.filter((d) => d.owner && !d.owner.guest).map((d, i) => ({
    rank: i + 1,
    user: person(d.owner),
    score: d.accusation?.score ?? 0,
    correct: d.status === 'solved',
    seconds: d.accusation?.at ? Math.round((new Date(d.accusation.at) - new Date(d.createdAt)) / 1000) : null,
    me: String(d.owner?._id) === req.auth.userId,
  }));

  const mine = await Case.findOne({ owner: req.auth.userId, daily: date }).select('status accusation createdAt').lean();
  let me = null;
  if (mine && mine.status !== 'open') {
    const better = await Case.countDocuments({
      ...who,
      daily: date,
      status: { $in: ['solved', 'failed'] },
      $or: [{ 'accusation.score': { $gt: mine.accusation.score } }, { 'accusation.score': mine.accusation.score, 'accusation.at': { $lt: mine.accusation.at } }],
    });
    me = { rank: better + 1, score: mine.accusation.score, correct: mine.status === 'solved' };
  } else if (mine) me = { rank: null, playing: true };

  const total = await Case.countDocuments({ daily: date, status: { $in: ['solved', 'failed'] }, ...who });
  res.json({ ok: true, date, total, rows: rows.slice(0, 50), me, scope: ids ? 'friends' : 'everyone', circle: ids?.length || null });
});

/** career: total score across every solved case */
router.get('/all-time', async (req, res) => {
  const ids = await circle(req);
  const who = ids ? { _id: { $in: ids } } : {};
  const users = await User.find({ 'stats.totalScore': { $gt: 0 }, guest: { $ne: true }, ...who })
    .sort({ 'stats.totalScore': -1, createdAt: 1 })
    .limit(50)
    .select('username displayName avatar stats')
    .lean();
  const rows = users.map((u, i) => ({
    rank: i + 1,
    user: person(u),
    score: u.stats.totalScore,
    solved: u.stats.casesSolved,
    title: rankFor(u.stats.casesSolved),
    me: String(u._id) === req.auth.userId,
  }));
  const meUser = await User.findById(req.auth.userId).select('stats').lean();
  const myScore = meUser?.stats?.totalScore || 0;
  const me = myScore > 0 ? { rank: (await User.countDocuments({ 'stats.totalScore': { $gt: myScore }, ...who })) + 1, score: myScore } : null;
  res.json({ ok: true, rows, me, scope: ids ? 'friends' : 'everyone', circle: ids?.length || null });
});

export default router;
