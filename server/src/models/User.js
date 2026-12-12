import mongoose from 'mongoose';
import { availablePortraits } from '../data/catalog.js';

export const AVATAR_VARIANTS = ['plain', 'hat', 'bun', 'glasses'];
export const AVATAR_TINTS = ['ash', 'blood', 'bile', 'brass', 'night'];
export const AVATAR_PORTRAITS = availablePortraits().map((p) => p.id);

/**
 * Every detective shows a face. A painted portrait is stored once chosen; until then one is
 * picked from the username so it never changes. 'none' means the player chose a silhouette.
 */
export function avatarFor(u) {
  const a = { variant: 'plain', tint: 'ash', ...(u?.avatar?.toObject?.() || u?.avatar || {}) };
  if (a.portrait && (a.portrait === 'none' || AVATAR_PORTRAITS.includes(a.portrait))) return a;
  const h = [...String(u?.username || '')].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return { ...a, portrait: AVATAR_PORTRAITS[h % AVATAR_PORTRAITS.length] };
}

const RANKS = [
  [100, 'Legend'],
  [50, 'Chief Inspector'],
  [25, 'Detective'],
  [10, 'Inspector'],
  [3, 'Gumshoe'],
  [0, 'Rookie'],
];

export function rankFor(solved = 0) {
  return RANKS.find(([min]) => solved >= min)[1];
}

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true, minlength: 3, maxlength: 20 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, required: true, trim: true, maxlength: 30 },
    passwordHash: { type: String, required: true, select: false },
    bio: { type: String, default: '', maxlength: 160 },
    avatar: {
      variant: { type: String, enum: AVATAR_VARIANTS, default: 'plain' },
      tint: { type: String, enum: AVATAR_TINTS, default: 'ash' },
      portrait: { type: String, default: null }, // a portrait id, 'none' for a silhouette, null = derived
    },
    stats: {
      casesPlayed: { type: Number, default: 0 },
      casesSolved: { type: Number, default: 0 },
      wrongAccusations: { type: Number, default: 0 },
      bestStreak: { type: Number, default: 0 },
      currentStreak: { type: Number, default: 0 },
      totalScore: { type: Number, default: 0 },
      puzzlesSolved: { type: Number, default: 0 },
      dailySolved: { type: Number, default: 0 },
      dailyStreak: { type: Number, default: 0 },
      lastDailyDate: { type: String, default: null },
    },
    following: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [], index: true },
    achievements: { type: [{ _id: false, id: String, at: Date }], default: [] },
    lastLoginAt: Date,
    // a one-click visitor: no real email or password yet. Deleted after 30 days unless claimed
    guest: { type: Boolean, default: false },
    guestExpiresAt: { type: Date, default: undefined },
  },
  { timestamps: true }
);

userSchema.index({ 'stats.totalScore': -1 });
userSchema.index({ guestExpiresAt: 1 }, { expireAfterSeconds: 0 });

userSchema.virtual('rank').get(function () {
  return rankFor(this.stats?.casesSolved);
});

userSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

/** fields anyone can see */
userSchema.methods.toPublic = function () {
  const { id, username, displayName, bio, avatar, stats, rank, achievements, createdAt } = this.toJSON();
  return { id, username, displayName, bio, avatar: avatarFor({ username, avatar }), stats, rank, achievements, createdAt };
};

export const User = mongoose.model('User', userSchema);
