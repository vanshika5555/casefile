import mongoose from 'mongoose';

/** one row per AI call, for the ops dashboard; kept 30 days */
const aiLogSchema = new mongoose.Schema({
  kind: { type: String, enum: ['case', 'reply'], required: true },
  ok: { type: Boolean, required: true },
  attempts: { type: Number, default: 1 },
  ms: { type: Number, default: 0 },
  model: { type: String, default: null },
  error: { type: String, default: null },
  at: { type: Date, default: Date.now },
});
aiLogSchema.index({ at: 1 }, { expireAfterSeconds: 30 * 24 * 3600 });
aiLogSchema.index({ kind: 1, at: -1 });

export const AiLog = mongoose.model('AiLog', aiLogSchema);

/** never let logging break a request */
export function logAi(row) {
  if (mongoose.connection.readyState !== 1) return;
  AiLog.create(row).catch(() => {});
}
