import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, detective, skip } from './helpers.js';
import { DEMO_CASE } from '../../src/services/ai/demoCase.js';

const KILLER = DEMO_CASE.truth.killerId;
const ROOMS = [...new Set([DEMO_CASE.victim.foundIn, ...DEMO_CASE.clues.map((c) => c.roomId)])];

describe('API', { skip }, () => {
  let app;
  before(async () => (app = await setup()));
  after(teardown);

  test('auth: register, refresh rotates, an old refresh token is rejected', async () => {
    const d = await detective(app);
    const me = await d.get('/auth/me');
    assert.equal(me.status, 200);
    const oldCookie = (await d.agent.post('/api/auth/refresh')).headers['set-cookie'];
    assert.ok(oldCookie);
    const r2 = await d.agent.post('/api/auth/refresh');
    assert.equal(r2.status, 200);
    // replay the first rotated cookie by hand
    const replay = await request(app).post('/api/auth/refresh').set('Cookie', oldCookie);
    assert.equal(replay.status, 401);
  });

  test('protected routes need a token', async () => {
    assert.equal((await request(app).get('/api/cases')).status, 401);
  });

  test('the truth never leaves the server while the case is open', async () => {
    const d = await detective(app);
    const { body } = await d.post('/cases', { difficulty: 'normal' });
    const id = body.case.id;
    for (const r of ROOMS) await d.post(`/cases/${id}/rooms/${r}/search`);
    const full = JSON.stringify((await d.get(`/cases/${id}`)).body);
    assert.ok(!full.includes(DEMO_CASE.truth.method), 'method leaked');
    assert.ok(!full.includes('"killerId"'), 'killer leaked');
    assert.ok(!full.includes('redHerring'), 'red herring flags leaked');
    assert.equal((await d.get(`/cases/${id}`)).body.case.reveal, undefined);
  });

  test('cases are private to their owner', async () => {
    const a = await detective(app);
    const b = await detective(app);
    const { body } = await a.post('/cases');
    assert.equal((await b.get(`/cases/${body.case.id}`)).status, 404);
  });

  test('full game: search, puzzles, hunch, one accusation, reveal', async () => {
    const d = await detective(app);
    const { body } = await d.post('/cases', { difficulty: 'nightmare' });
    const id = body.case.id;
    assert.equal(body.case.questionsPerSuspect, 7);
    for (const r of ROOMS) await d.post(`/cases/${id}/rooms/${r}/search`);
    const c = (await d.get(`/cases/${id}`)).body.case;
    const locked = c.clues.filter((x) => x.locked);
    assert.ok(locked.length >= 3);

    // a wrong answer to a server-checked lock fails; skipping opens it
    const serverLock = locked.find((x) => ['code', 'cipher', 'morse', 'fingerprint'].includes(x.lock.type)) || locked[0];
    const wrong = await d.post(`/cases/${id}/clues/${serverLock.id}/unlock`, { answer: 'definitely-wrong' });
    assert.equal(wrong.body.solved, false);
    for (const l of locked) assert.equal((await d.post(`/cases/${id}/clues/${l.id}/unlock`, { skip: true })).body.solved, true);

    const hint = await d.post(`/cases/${id}/hint`);
    assert.equal(hint.status, 200);
    assert.ok(!hint.body.hint.text.includes(DEMO_CASE.suspects.find((s) => s.id === KILLER).name));

    const evidence = DEMO_CASE.clues.filter((x) => x.pointsTo === KILLER && !x.redHerring).slice(0, 2).map((x) => x.id);
    const acc = await d.post(`/cases/${id}/accuse`, { suspectId: KILLER, evidence });
    assert.equal(acc.status, 200);
    assert.equal(acc.body.reveal.accusation.correct, true);
    assert.ok(acc.body.reveal.accusation.breakdown.some((b) => b.label.startsWith('Nightmare')));
    assert.ok(acc.body.newAchievements.some((a) => a.id === 'first_blood'));

    assert.equal((await d.post(`/cases/${id}/accuse`, { suspectId: KILLER, evidence })).status, 409, 'second accusation must fail');
    assert.equal((await d.get(`/cases/${id}`)).body.case.reveal.truth.killerId, KILLER);
    const me = (await d.get('/auth/me')).body.user;
    assert.equal(me.stats.casesSolved, 1);
    assert.equal(me.stats.totalScore, acc.body.reveal.accusation.score);
  });

  test('showing evidence breaks a lie only when it points at that suspect', async () => {
    const d = await detective(app);
    const id = (await d.post('/cases')).body.case.id;
    for (const r of ROOMS) await d.post(`/cases/${id}/rooms/${r}/search`);
    const c = (await d.get(`/cases/${id}`)).body.case;
    for (const l of c.clues.filter((x) => x.locked)) await d.post(`/cases/${id}/clues/${l.id}/unlock`, { skip: true });
    const onKiller = DEMO_CASE.clues.find((x) => x.pointsTo === KILLER && !x.redHerring);
    const innocent = DEMO_CASE.suspects.find((s) => s.id !== KILLER && !DEMO_CASE.clues.some((x) => x.id === onKiller.id && x.pointsTo === s.id));
    const miss = await d.post(`/cases/${id}/suspects/${innocent.id}/ask`, { evidenceId: onKiller.id });
    assert.equal(miss.status, 200);
    assert.equal(miss.body.interrogation.caught, false);
    const hit = await d.post(`/cases/${id}/suspects/${KILLER}/ask`, { evidenceId: onKiller.id, question: 'Care to explain?' });
    assert.equal(hit.body.interrogation.caught, true);
    assert.ok(hit.body.interrogation.notes.some((n) => n.kind === 'admission'));
    assert.equal(hit.body.interrogation.messages.at(-2).evidence, onKiller.id);
    assert.equal((await d.post(`/cases/${id}/suspects/${KILLER}/ask`, { evidenceId: 'zz' })).status, 400);
  });

  test('red strings: only found clues and real suspects are kept', async () => {
    const d = await detective(app);
    const id = (await d.post('/cases')).body.case.id;
    for (const r of ROOMS) await d.post(`/cases/${id}/rooms/${r}/search`);
    const c = (await d.get(`/cases/${id}`)).body.case;
    const open = c.clues.find((x) => !x.locked);
    const locked = c.clues.find((x) => x.locked);
    const r = await d.put(`/cases/${id}/links`, { links: [{ clue: open.id, suspect: KILLER }, { clue: open.id, suspect: KILLER }, { clue: 'c99', suspect: KILLER }, { clue: locked.id, suspect: KILLER }, { clue: open.id, suspect: 'nobody' }] });
    assert.deepEqual(r.body.links, [{ clue: open.id, suspect: KILLER }]);
    assert.deepEqual((await d.get(`/cases/${id}`)).body.case.links, [{ clue: open.id, suspect: KILLER }]);
  });

  test('shared results: only closed cases, no spoilers, a real PNG card', async () => {
    const d = await detective(app);
    const id = (await d.post('/cases')).body.case.id;
    assert.equal((await request(app).get(`/api/share/${id}`)).status, 404, 'open cases are not shareable');
    for (const r of ROOMS) await d.post(`/cases/${id}/rooms/${r}/search`);
    const c = (await d.get(`/cases/${id}`)).body.case;
    for (const l of c.clues.filter((x) => x.locked)) await d.post(`/cases/${id}/clues/${l.id}/unlock`, { skip: true });
    await d.post(`/cases/${id}/accuse`, { suspectId: KILLER, evidence: [DEMO_CASE.clues.find((x) => x.pointsTo === KILLER).id] });
    const pub = await request(app).get(`/api/share/${id}`);
    assert.equal(pub.status, 200);
    assert.equal(pub.body.share.correct, true);
    const killerName = DEMO_CASE.suspects.find((s) => s.id === KILLER).name;
    assert.ok(!JSON.stringify(pub.body).includes(killerName), 'share page names the killer');
    const png = await request(app).get(`/api/share/${id}/card.png`).buffer(true);
    assert.equal(png.headers['content-type'], 'image/png');
    assert.equal(png.body.subarray(1, 4).toString(), 'PNG');
  });

  test('friends: follow, profile counts, and a friends-only board', async () => {
    const a = await detective(app);
    const b = await detective(app);
    const c = await detective(app);
    for (const d of [a, b, c]) {
      const id = (await d.post('/cases')).body.case.id;
      for (const r of ROOMS) await d.post(`/cases/${id}/rooms/${r}/search`);
      const cs = (await d.get(`/cases/${id}`)).body.case;
      for (const l of cs.clues.filter((x) => x.locked)) await d.post(`/cases/${id}/clues/${l.id}/unlock`, { skip: true });
      await d.post(`/cases/${id}/accuse`, { suspectId: KILLER, evidence: [DEMO_CASE.clues.find((x) => x.pointsTo === KILLER && !x.redHerring).id] });
    }
    assert.equal((await a.post(`/users/${b.user.username}/follow`)).status, 200);
    assert.equal((await a.post(`/users/${a.user.username}/follow`)).status, 400, 'cannot follow yourself');
    const prof = (await a.get(`/users/${b.user.username}`)).body.user;
    assert.equal(prof.followers, 1);
    assert.equal(prof.followedByMe, true);
    const friends = (await a.get('/leaderboard/all-time?scope=friends')).body;
    const names = friends.rows.map((r) => r.user.username).sort();
    assert.deepEqual(names, [a.user.username, b.user.username].sort());
    assert.ok(!names.includes(c.user.username));
    await a.agent.delete(`/api/users/${b.user.username}/follow`).set('Authorization', `Bearer ${(await a.agent.post('/api/auth/refresh')).body.accessToken}`);
    assert.equal((await a.get('/leaderboard/all-time?scope=friends')).body.rows.length, 1);
  });

  test('admin overview: closed to players, open to the house, and AI calls are logged', async () => {
    const { env } = await import('../../src/config/env.js');
    const { __setProvider } = await import('../../src/services/caseGenerator.js');
    const boss = await detective(app);
    assert.equal((await boss.get('/admin/overview')).status, 403);
    env.ADMIN_USERNAMES.push(boss.user.username);
    // a fake model that returns the demo case, so the AI path (and its log row) runs
    __setProvider({ generateJson: async () => ({ json: structuredClone(DEMO_CASE), text: '{}' }) });
    try {
      assert.equal((await boss.post('/cases')).status, 201);
    } finally {
      __setProvider(null);
    }
    await new Promise((r) => setTimeout(r, 200)); // the log write is fire-and-forget
    const o = await boss.get('/admin/overview');
    assert.equal(o.status, 200);
    assert.ok(o.body.players.total >= 1);
    assert.equal(o.body.perDay.length, 14);
    assert.ok(o.body.ai.cases.calls >= 1);
    assert.equal(o.body.ai.cases.successRate, 100);
    assert.equal((await boss.get('/auth/me')).body.user.isAdmin, true);
    env.ADMIN_USERNAMES.length = 0;
  });

  test('a requested scene is validated and passed to the case writer', async () => {
    const { __setProvider } = await import('../../src/services/caseGenerator.js');
    const d = await detective(app);
    assert.equal((await d.post('/cases', { theme: '<script>x</script>' })).status, 400);
    assert.equal((await d.post('/cases', { theme: 'x'.repeat(200) })).status, 400);
    let seen = '';
    __setProvider({ generateJson: async ({ messages }) => ((seen = messages[0].text), { json: structuredClone(DEMO_CASE), text: '{}' }) });
    try {
      const r = await d.post('/cases', { difficulty: 'easy', theme: 'A monsoon wedding in an old Kolkata mansion' });
      assert.equal(r.status, 201);
      assert.equal(r.body.case.theme, 'A monsoon wedding in an old Kolkata mansion');
      assert.ok(seen.includes('"A monsoon wedding in an old Kolkata mansion"'));
    } finally {
      __setProvider(null);
    }
  });

  test('the training room serves every game and checks answers without a case', async () => {
    const list = await request(app).get('/api/practice');
    assert.equal(list.status, 200);
    for (const type of list.body.types) {
      for (const level of ['easy', 'nightmare']) {
        const g = await request(app).get(`/api/practice/${type}?level=${level}&seed=abc`);
        assert.equal(g.status, 200, type);
        assert.equal(g.body.lock.type, type);
        assert.ok(!JSON.stringify(g.body).includes('"answer"'), `${type} leaks no answer`);
        const h = await request(app).post(`/api/practice/${type}/hint`).send({ level, seed: 'abc' });
        assert.ok(h.body.hint.text, type);
      }
    }
    const g = await request(app).get('/api/practice/alibi?level=easy&seed=k9');
    const wrong = await request(app).post('/api/practice/alibi/check').send({ level: 'easy', seed: 'k9', answer: 'zzz' });
    assert.equal(wrong.body.solved, false);
    assert.equal((await request(app).get('/api/practice/nope')).status, 404);
    assert.equal((await request(app).post('/api/practice/alibi/check').send({ level: 'easy', seed: '../x' })).status, 400);
    assert.deepEqual(g.body.lock, (await request(app).get('/api/practice/alibi?level=easy&seed=k9')).body.lock, 'same seed, same puzzle');
  });

  test('a guest plays in one click, stays off the board, and can claim the account', async () => {
    const agent = request.agent(app);
    const g = await agent.post('/api/auth/guest');
    assert.equal(g.status, 201);
    assert.ok(g.body.user.guest && g.body.user.username.startsWith('guest_'));
    const H = { Authorization: `Bearer ${g.body.accessToken}` };
    const c = await agent.post('/api/cases').set(H).send({ difficulty: 'easy' });
    assert.equal(c.status, 201);

    // guests have a smaller daily allowance
    const { env } = await import('../../src/config/env.js');
    const was = env.GUEST_CASES_PER_DAY;
    env.GUEST_CASES_PER_DAY = 1;
    try {
      const capped = await agent.post('/api/cases').set(H).send({});
      assert.equal(capped.status, 429);
      assert.match(capped.body.error, /Save your account/);
    } finally {
      env.GUEST_CASES_PER_DAY = was;
    }

    // nobody can register a guest_ name
    assert.equal((await request(app).post('/api/auth/register').send({ username: 'guest_abc', email: 'x1@y.com', password: 'supersecret' })).status, 400);

    const name = 'kept' + Date.now().toString(36).slice(-6);
    const claim = await agent.post('/api/auth/claim').set(H).send({ username: name, email: `${name}@x.com`, password: 'supersecret' });
    assert.equal(claim.status, 200);
    assert.equal(claim.body.user.guest, false);
    assert.equal(claim.body.user.username, name);
    assert.equal(claim.body.user.displayName, name, 'the visitor name goes with the guest');
    const H2 = { Authorization: `Bearer ${claim.body.accessToken}` };
    const mine = await agent.get('/api/cases').set(H2);
    assert.equal(mine.body.cases.length, 1, 'the case played as a guest is still there');
    assert.equal((await agent.post('/api/auth/claim').set(H2).send({ username: name + 'x', email: `${name}x@x.com`, password: 'supersecret' })).status, 400);
    const login = await request(app).post('/api/auth/login').send({ identifier: name, password: 'supersecret' });
    assert.equal(login.status, 200);
  });

  test('public stats count real detectives, not guests', async () => {
    const r = await request(app).get('/api/stats');
    assert.equal(r.status, 200);
    assert.equal(r.body.live, true);
    for (const k of ['cases', 'solved', 'detectives', 'puzzles', 'questions']) assert.equal(typeof r.body[k], 'number', k);
    assert.ok(!('users' in r.body) && !JSON.stringify(r.body).includes('@'), 'nothing personal');
  });

  test('questions run out at the difficulty limit', async () => {
    const d = await detective(app);
    const id = (await d.post('/cases', { difficulty: 'nightmare' })).body.case.id;
    for (let i = 0; i < 7; i++) assert.equal((await d.post(`/cases/${id}/suspects/s1/ask`, { question: `Question ${i}?` })).status, 200);
    assert.equal((await d.post(`/cases/${id}/suspects/s1/ask`, { question: 'One more?' })).status, 429);
  });

  test('squad: join by code, shared state, vote, host-only accusation, shared credit', async () => {
    const host = await detective(app);
    const id = (await host.post('/cases')).body.case.id;
    const { code } = (await host.post(`/cases/${id}/squad`)).body;
    assert.match(code, /^[A-Z0-9]{6}$/);

    const friends = [await detective(app), await detective(app), await detective(app)];
    for (const f of friends) assert.equal((await f.post('/squads/join', { code })).body.caseId, id);
    const fifth = await detective(app);
    assert.equal((await fifth.post('/squads/join', { code })).status, 409, 'squad cap');

    await friends[0].post(`/cases/${id}/rooms/cellar/search`);
    assert.ok((await host.get(`/cases/${id}`)).body.case.rooms.find((r) => r.id === 'cellar').searched, 'search is shared');

    await friends[1].post(`/cases/${id}/vote`, { suspectId: KILLER });
    assert.equal(Object.values((await host.get(`/cases/${id}`)).body.case.votes)[0], KILLER);

    for (const r of ROOMS) await host.post(`/cases/${id}/rooms/${r}/search`);
    const c = (await host.get(`/cases/${id}`)).body.case;
    for (const l of c.clues.filter((x) => x.locked)) await host.post(`/cases/${id}/clues/${l.id}/unlock`, { skip: true });
    const ev = [DEMO_CASE.clues.find((x) => x.pointsTo === KILLER && !x.redHerring).id];

    assert.equal((await friends[2].post(`/cases/${id}/accuse`, { suspectId: KILLER, evidence: ev })).status, 403);
    const acc = await host.post(`/cases/${id}/accuse`, { suspectId: KILLER, evidence: ev });
    assert.equal(acc.status, 200);
    for (const f of friends) assert.equal((await f.get('/auth/me')).body.user.stats.casesSolved, 1);
  });

  test('daily case: one per player, same puzzles for everyone, ranked board', async () => {
    const a = await detective(app);
    const b = await detective(app);
    const da = (await a.get('/daily')).body.daily;
    assert.ok(da.date && da.title);
    const ca = (await a.post('/daily/play')).body.caseId;
    const cb = (await b.post('/daily/play')).body.caseId;
    assert.equal((await a.post('/daily/play')).body.caseId, ca, 'second play resumes');
    assert.equal((await a.post(`/cases/${ca}/squad`)).status, 400, 'daily is solo');

    for (const [d, id] of [[a, ca], [b, cb]]) for (const r of ROOMS) await d.post(`/cases/${id}/rooms/${r}/search`);
    const types = async (d, id) => (await d.get(`/cases/${id}`)).body.case.clues.filter((x) => x.locked).map((x) => `${x.id}:${x.lock.type}`).sort();
    assert.deepEqual(await types(a, ca), await types(b, cb));

    for (const [d, id] of [[a, ca], [b, cb]]) {
      const c = (await d.get(`/cases/${id}`)).body.case;
      for (const l of c.clues.filter((x) => x.locked)) await d.post(`/cases/${id}/clues/${l.id}/unlock`, { skip: true });
    }
    const good = DEMO_CASE.clues.filter((x) => x.pointsTo === KILLER && !x.redHerring).slice(0, 3).map((x) => x.id);
    await a.post(`/cases/${ca}/accuse`, { suspectId: KILLER, evidence: good });
    await b.post(`/cases/${cb}/accuse`, { suspectId: DEMO_CASE.suspects.find((s) => s.id !== KILLER).id, evidence: good });
    const board = (await b.get('/leaderboard/daily')).body;
    assert.equal(board.rows[0].user.username, a.user.username);
    assert.equal(board.me.rank, 2);
  });
});
