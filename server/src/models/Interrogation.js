import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['detective', 'suspect'], required: true },
    by: { type: String, default: null }, // which squad member asked
    evidence: { type: String, default: null }, // clue id laid on the table
    text: { type: String, required: true, maxlength: 2000 },
    mood: { type: String, default: null },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
);

/** one detective ↔ one suspect conversation inside one case */
const interrogationSchema = new mongoose.Schema(
  {
    case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    suspectId: { type: String, required: true },
    messages: { type: [messageSchema], default: [] },
    stress: { type: Number, default: 10, min: 0, max: 100 },
    revealedKnows: { type: [Number], default: [] },
    brokenLies: { type: [Number], default: [] },
  },
  { timestamps: true }
);

interrogationSchema.index({ case: 1, suspectId: 1 }, { unique: true });

export const moodFor = (stress) => (stress >= 85 ? 'breaking' : stress >= 60 ? 'rattled' : stress >= 30 ? 'nervous' : 'calm');

export const Interrogation = mongoose.model('Interrogation', interrogationSchema);
