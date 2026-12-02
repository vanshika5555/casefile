import { io } from 'socket.io-client';

const URL = import.meta.env.VITE_API_URL || undefined; // undefined → same origin (Vite proxy in dev)

export const socket = io(URL, {
  autoConnect: false,
  withCredentials: true,
});
