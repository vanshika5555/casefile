import { io } from 'socket.io-client';
import { getAccessToken, refreshSession } from './api.js';

const URL = import.meta.env.VITE_API_URL || undefined; // undefined → same origin (Vite proxy in dev)

export const socket = io(URL, {
  autoConnect: false,
  withCredentials: true,
  // sent on every (re)connect, so a fresh token is used after a refresh
  auth: (cb) => cb({ token: getAccessToken() }),
});

/** connect as the signed-in user (reconnecting if the socket was opened anonymously) */
export async function connectAsUser() {
  if (!getAccessToken()) await refreshSession().catch(() => null);
  if (socket.connected && socket.__authed) return;
  if (socket.connected) socket.disconnect();
  socket.__authed = !!getAccessToken();
  socket.connect();
}
