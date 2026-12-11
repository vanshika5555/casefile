/**
 * Realtime glue: routes call emitCase() after a change, and every squad member
 * viewing that case gets the event over Socket.io.
 */
import mongoose from 'mongoose';
import { verifyAccess } from './tokens.js';
import { Case } from '../models/Case.js';
import { User, avatarFor } from '../models/User.js';

let io = null;
const room = (caseId) => `case:${caseId}`;

export function emitCase(caseId, type, payload = {}) {
  io?.to(room(caseId)).emit('case:event', { type, at: Date.now(), ...payload });
}

/** who is looking at this case right now */
async function presence(caseId) {
  if (!io) return [];
  const sockets = await io.in(room(caseId)).fetchSockets();
  const seen = new Map();
  for (const s of sockets) if (s.data.user) seen.set(s.data.user.id, s.data.user);
  return [...seen.values()];
}

const broadcastPresence = async (caseId) => io?.to(room(caseId)).emit('case:presence', { online: await presence(caseId) });

export function attachRealtime(server) {
  io = server;
  // optional auth: the landing page connects anonymously; case rooms need a user
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const p = verifyAccess(token);
        const u = await User.findById(p.sub).select('username displayName avatar').lean();
        if (u) socket.data.user = { id: String(u._id), username: u.username, displayName: u.displayName, avatar: avatarFor(u) };
      } catch {
        /* expired or bad token: stay anonymous */
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    socket.emit('server:hello', { id: socket.id, at: Date.now() });

    socket.on('case:join', async ({ caseId } = {}, ack) => {
      const u = socket.data.user;
      if (!u || !mongoose.isValidObjectId(caseId)) return ack?.({ ok: false });
      const allowed = await Case.exists({ _id: caseId, $or: [{ owner: u.id }, { members: u.id }] });
      if (!allowed) return ack?.({ ok: false });
      socket.data.cases ||= new Set();
      socket.data.cases.add(caseId);
      await socket.join(room(caseId));
      ack?.({ ok: true });
      broadcastPresence(caseId);
    });

    socket.on('case:leave', async ({ caseId } = {}) => {
      if (!caseId) return;
      await socket.leave(room(caseId));
      socket.data.cases?.delete(caseId);
      broadcastPresence(caseId);
    });

    socket.on('disconnect', () => {
      for (const caseId of socket.data.cases || []) broadcastPresence(caseId);
    });
  });
}
