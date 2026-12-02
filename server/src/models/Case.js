import mongoose from 'mongoose';

const caseSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    number: { type: String, required: true },
    status: { type: String, enum: ['open', 'solved', 'failed'], default: 'open' },
    source: { type: String, enum: ['gemini', 'demo'], required: true },
    model: { type: String, default: null },
    title: { type: String, required: true },
    // the whole case, truth file included. Never selected by default, never sent raw.
    file: { type: mongoose.Schema.Types.Mixed, required: true, select: false },
  },
  { timestamps: true }
);

caseSchema.index({ owner: 1, createdAt: -1 });

/** what the detective is allowed to see */
export function toPublicCase(doc, file) {
  const f = file || doc.file;
  const rooms = [...new Set([f.victim.foundIn, ...f.clues.map((c) => c.roomId)])];
  return {
    id: String(doc._id),
    number: doc.number,
    status: doc.status,
    source: doc.source,
    createdAt: doc.createdAt,
    title: f.title,
    tagline: f.tagline,
    setting: f.setting,
    victim: f.victim,
    briefing: f.briefing,
    suspects: f.suspects.map(({ id, name, age, gender, occupation, relation, portraitId, personality, alibi, opening }) => ({
      id, name, age, gender, occupation, relation, portraitId, personality, alibi, opening,
    })),
    rooms: rooms.map((id) => ({ id, clueCount: f.clues.filter((c) => c.roomId === id).length })),
    clueCount: f.clues.length,
  };
}

export const Case = mongoose.model('Case', caseSchema);
