import mongoose from 'mongoose';

const caseSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    number: { type: String, required: true },
    status: { type: String, enum: ['open', 'solved', 'failed'], default: 'open' },
    source: { type: String, enum: ['gemini', 'demo'], required: true },
    daily: { type: String, default: null }, // YYYY-MM-DD when this is a player's copy of the daily case
    model: { type: String, default: null },
    title: { type: String, required: true },
    // the whole case, truth file included. Never selected by default, never sent raw.
    file: { type: mongoose.Schema.Types.Mixed, required: true, select: false },
    searchedRooms: { type: [String], default: [] },
    // puzzle locks on clues (answers inside) — never sent raw
    locks: { type: mongoose.Schema.Types.Mixed, default: null, select: false },
    // clueId → 'solved' | 'skipped'
    unlocked: { type: mongoose.Schema.Types.Mixed, default: {} },
    difficulty: { type: String, enum: ['easy', 'normal', 'nightmare'], default: 'normal' },
    theme: { type: String, default: null, maxlength: 140 }, // the scene the player asked for
    hints: { type: [{ _id: false, level: Number, kind: String, text: String, at: Date }], default: [] },
    lockHints: { type: [String], default: [] }, // clue ids whose puzzle hint was taken
    pinned: { type: [String], default: [] },
    links: { type: [{ _id: false, clue: String, suspect: String }], default: [] }, // red strings on the board
    // squad mode: friends who joined with the invite code, and their votes
    members: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [], index: true },
    squadCode: { type: String, default: null },
    votes: { type: mongoose.Schema.Types.Mixed, default: {} }, // userId → suspectId
    accusation: {
      suspectId: String,
      evidence: [String],
      weapon: String,
      motive: String,
      correct: Boolean,
      score: Number,
      breakdown: mongoose.Schema.Types.Mixed,
      at: Date,
    },
  },
  { timestamps: true }
);

caseSchema.index({ owner: 1, createdAt: -1 });
// one attempt per player per day
caseSchema.index({ owner: 1, daily: 1 }, { unique: true, partialFilterExpression: { daily: { $type: 'string' } } });
caseSchema.index({ daily: 1, status: 1 });
caseSchema.index({ squadCode: 1 }, { unique: true, partialFilterExpression: { squadCode: { $type: 'string' } } });

import { publicLock } from '../services/locks.js';
import { deductionOptions } from '../services/deduction.js';
import { difficultyOf, MAX_HINTS, HINT_COST } from '../services/difficulty.js';

const publicClue = ({ id, title, roomId, description }) => ({ id, title, roomId, description });

/** a found clue as the player sees it: full if unlocked, a locked stub otherwise */
export function visibleClue(doc, clue) {
  const lock = doc.locks?.[clue.id];
  if (lock && !doc.unlocked?.[clue.id]) return { id: clue.id, roomId: clue.roomId, locked: true, lock: publicLock(lock) };
  return { ...publicClue(clue), via: doc.unlocked?.[clue.id] || null };
}

/** clue ids the player can actually cite */
export function usableClueIds(doc) {
  return new Set(
    doc.file.clues.filter((c) => doc.searchedRooms.includes(c.roomId) && (!doc.locks?.[c.id] || doc.unlocked?.[c.id])).map((c) => c.id)
  );
}

/** what the detective is allowed to see */
export function toPublicCase(doc, file) {
  const f = file || doc.file;
  const rooms = [...new Set([f.victim.foundIn, ...f.clues.map((c) => c.roomId)])];
  const searched = doc.searchedRooms || [];
  const pub = {
    id: String(doc._id),
    number: doc.number,
    status: doc.status,
    source: doc.source,
    daily: doc.daily || null,
    difficulty: doc.difficulty || 'normal',
    theme: doc.theme || null,
    questionsPerSuspect: difficultyOf(doc).questions,
    hints: (doc.hints || []).map(({ level, text }) => ({ level, text })),
    hintsLeft: MAX_HINTS - (doc.hints?.length || 0),
    hintCost: HINT_COST,
    createdAt: doc.createdAt,
    title: f.title,
    tagline: f.tagline,
    setting: f.setting,
    victim: f.victim,
    briefing: f.briefing,
    suspects: f.suspects.map(({ id, name, age, gender, occupation, relation, portraitId, personality, alibi, opening }) => ({
      id, name, age, gender, occupation, relation, portraitId, personality, alibi, opening,
    })),
    rooms: rooms.map((id) => ({ id, clueCount: f.clues.filter((c) => c.roomId === id).length, searched: searched.includes(id) })),
    clueCount: f.clues.length,
    clues: f.clues.filter((c) => searched.includes(c.roomId)).map((c) => visibleClue(doc, c)),
    pinned: doc.pinned || [],
    links: (doc.links || []).map(({ clue, suspect }) => ({ clue, suspect })),
    squad: (doc.members || []).length > 0 || !!doc.squadCode,
    deduction: (({ weapons, motives }) => ({ weapons, motives }))(deductionOptions(doc.daily ? `daily-${doc.daily}` : doc._id, f)),
    votes: doc.votes || {},
  };
  // once the case is closed, the truth is earned
  if (doc.status !== 'open' && doc.accusation?.suspectId) pub.reveal = buildReveal(doc, f);
  return pub;
}

export function buildReveal(doc, f) {
  return {
    accusation: {
      suspectId: doc.accusation.suspectId,
      evidence: doc.accusation.evidence,
      correct: doc.accusation.correct,
      score: doc.accusation.score,
      breakdown: doc.accusation.breakdown,
      weapon: doc.accusation.weapon || null,
      motive: doc.accusation.motive || null,
      at: doc.accusation.at,
    },
    truth: f.truth,
    suspects: f.suspects.map(({ id, motive, secret, lies }) => ({ id, motive, secret, lies })),
    clues: f.clues.map(({ id, title, roomId, description, pointsTo, redHerring }) => ({
      id, title, roomId, description, pointsTo, redHerring,
      puzzle: doc.locks?.[id]?.type || null,
      via: doc.unlocked?.[id] || null,
    })),
  };
}

export const Case = mongoose.model('Case', caseSchema);
