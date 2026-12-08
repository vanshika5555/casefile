import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../../src/app.js';

export const DB_URI = process.env.TEST_MONGO_URI;
export const skip = !DB_URI && 'set TEST_MONGO_URI to run API tests';

export async function setup() {
  const name = `casefile_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const uri = DB_URI.includes('?') ? DB_URI.replace(/\/[^/?]*\?/, `/${name}?`) : `${DB_URI.replace(/\/[^/]*$/, '')}/${name}`;
  await mongoose.connect(uri);
  // build indexes first (unique ones matter for the race tests); tolerate engines without TTL support
  await Promise.allSettled(Object.values(mongoose.models).map((m) => m.init()));
  return createApp();
}

export async function teardown() {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect();
}

let n = 0;
/** register a fresh detective; returns an agent that keeps the refresh cookie, plus helpers */
export async function detective(app, name = `det${Date.now() % 1e6}${n++}`) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ username: name, email: `${name}@test.dev`, password: 'supersecret1' });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  const auth = { Authorization: `Bearer ${res.body.accessToken}` };
  return {
    agent,
    user: res.body.user,
    get: (p) => agent.get(`/api${p}`).set(auth),
    post: (p, body = {}) => agent.post(`/api${p}`).set(auth).send(body),
    put: (p, body = {}) => agent.put(`/api${p}`).set(auth).send(body),
  };
}
