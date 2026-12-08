import mongoose from 'mongoose';

export const AVATAR_VARIANTS = ['plain', 'hat', 'bun', 'glasses'];
export const AVATAR_TINTS = ['ash', 'blood', 'bile', 'brass', 'night'];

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
    achievements: { type: [{ _id: false, id: String, at: Date }], default: [] },
    lastLoginAt: Date,
  },
  { timestamps: true }
);

userSchema.index({ 'stats.totalScore': -1 });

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
  return { id, username, displayName, bio, avatar, stats, rank, achievements, createdAt };
};

export const User = mongoose.model('User', userSchema);
