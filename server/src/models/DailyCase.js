import mongoose from 'mongoose';

/** one case per calendar day, shared by every player */
const dailySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true }, // YYYY-MM-DD in DAILY_TZ
    title: { type: String, required: true },
    source: { type: String, enum: ['gemini', 'demo'], required: true },
    model: { type: String, default: null },
    file: { type: mongoose.Schema.Types.Mixed, required: true, select: false },
  },
  { timestamps: true }
);

export const DailyCase = mongoose.model('DailyCase', dailySchema);
