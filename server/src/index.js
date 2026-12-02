import http from 'node:http';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const app = createApp();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: env.CLIENT_URL, credentials: true },
});

io.on('connection', (socket) => {
  socket.emit('server:hello', { id: socket.id, at: Date.now() });
  socket.on('disconnect', () => {});
});

await connectDB();

server.listen(env.PORT, () => {
  console.log(`[api] CASEFILE listening on http://localhost:${env.PORT}`);
});

const shutdown = (sig) => {
  console.log(`[api] ${sig} — shutting down`);
  io.close();
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
