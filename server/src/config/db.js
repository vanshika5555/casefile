import mongoose from 'mongoose';
import { env } from './env.js';

const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

export function dbState() {
  return STATES[mongoose.connection.readyState] ?? 'unknown';
}

export async function connectDB() {
  if (!env.MONGO_URI) {
    console.warn('[db] MONGO_URI not set — API runs without a database');
    return;
  }
  try {
    await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log(`[db] connected → ${mongoose.connection.name}`);
  } catch (err) {
    console.error(`[db] connection failed: ${err.message}`);
  }
}
