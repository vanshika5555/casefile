import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateLocks, publicLock, checkAnswer, hintFor, PUZZLE_TYPES, CLIENT_SOLVED } from '../../src/services/locks.js';
import { DEMO_CASE } from '../../src/services/ai/demoCase.js';

test('locks are deterministic for a seed', () => {
  assert.deepEqual(generateLocks('abc', DEMO_CASE), generateLocks('abc', DEMO_CASE));
  assert.notDeepEqual(generateLocks('abc', DEMO_CASE), generateLocks('xyz', DEMO_CASE));
});

test('difficulty changes how much evidence is locked, never all of it', () => {
  const n = (d) => Object.keys(generateLocks('seed', DEMO_CASE, d)).length;
  assert.ok(n(-1) < n(0) && n(0) < n(2));
  assert.ok(n(10) <= DEMO_CASE.clues.length - 1);
  assert.ok(n(-10) >= 2);
});

test('every puzzle type appears across many cases', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) Object.values(generateLocks(`c${i}`, DEMO_CASE)).forEach((l) => seen.add(l.type));
  assert.deepEqual([...seen].sort(), [...PUZZLE_TYPES].sort());
});

test('the public view never carries an answer or a seed', () => {
  for (let i = 0; i < 100; i++) {
    for (const lock of Object.values(generateLocks(`p${i}`, DEMO_CASE))) {
      const pub = publicLock(lock);
      assert.equal(pub.answer, undefined);
      const json = JSON.stringify(pub);
      // desk shows every word on purpose: the puzzle is knowing which object the riddle means
      if (!CLIENT_SOLVED.has(lock.type) && lock.type !== 'desk') assert.ok(!json.includes(`"${lock.answer}"`) || lock.type === 'cipher', `${lock.type} leaks its answer`);
      if (lock.type === 'desk') assert.ok(!('target' in pub) && !json.includes('"target"'), 'desk leaks which object is the answer');
      if (lock.type === 'fingerprint') assert.ok(!('seeds' in pub.params));
    }
  }
});

test('answers are checked server-side', () => {
  const all = [];
  for (let i = 0; i < 100; i++) all.push(...Object.values(generateLocks(`a${i}`, DEMO_CASE)));
  const morse = all.find((l) => l.type === 'morse');
  assert.ok(checkAnswer(morse, morse.answer.toLowerCase()));
  assert.ok(!checkAnswer(morse, 'WRONG'));
  const code = all.find((l) => l.type === 'code');
  assert.ok(checkAnswer(code, code.answer));
  assert.ok(!checkAnswer(code, '0000') || code.answer === '0000');
});

test('every fuse board has a route from terminal to terminal', () => {
  const N = 1, E = 2, S = 4, W = 8;
  const DIRS = [[N, -1, 0, S], [E, 0, 1, W], [S, 1, 0, N], [W, 0, -1, E]];
  let boards = 0;
  for (let i = 0; i < 300; i++) {
    for (const l of Object.values(generateLocks(`f${i}`, DEMO_CASE))) {
      if (l.type !== 'fuse') continue;
      boards++;
      const { rows, cols, startRow, endRow, tiles } = l.params;
      const seen = new Set();
      const q = [[startRow, 0, W]];
      let ok = false;
      while (q.length) {
        const [r, c, need] = q.shift();
        if (c >= cols) { if (r === endRow) ok = true; continue; }
        if (r < 0 || r >= rows || c < 0) continue;
        const k = r * cols + c;
        if (!(tiles[k] & need) || seen.has(k)) continue;
        seen.add(k);
        for (const [b, dr, dc, opp] of DIRS) if (tiles[k] & b && b !== need) q.push([r + dr, c + dc, opp]);
      }
      assert.ok(ok, `fuse board ${i} unsolvable`);
      assert.ok(l.params.rot.some((x) => x !== 0), 'board starts already solved');
    }
  }
  assert.ok(boards > 10);
});

test('puzzle difficulty scales the games themselves', () => {
  const find = (level, type) => {
    for (let i = 0; i < 400; i++) {
      const l = Object.values(generateLocks(`lv${i}`, DEMO_CASE, 2, level)).find((x) => x.type === type);
      if (l) return l;
    }
  };
  assert.ok(find('easy', 'musicbox').params.seq.length < find('nightmare', 'musicbox').params.seq.length);
  assert.ok(find('easy', 'fuse').params.tiles.length < find('nightmare', 'fuse').params.tiles.length);
  assert.ok(find('easy', 'hidden').params.find.length < find('nightmare', 'hidden').params.find.length);
  assert.equal(find('nightmare', 'slider').params.size, 4);
  assert.ok(find('easy', 'desk').params.objects.length < find('nightmare', 'desk').params.objects.length);
});

test('puzzle hints help without giving the answer away', () => {
  for (let i = 0; i < 150; i++) {
    for (const [id, lock] of Object.entries(generateLocks(`h${i}`, DEMO_CASE, 2))) {
      const clue = DEMO_CASE.clues.find((c) => c.id === id);
      const h = hintFor(lock, clue);
      assert.ok(h.text.length > 10);
      if (lock.type === 'fingerprint') assert.ok(!h.data.ruledOut.map(String).includes(lock.answer), 'rules out the real print');
      else if (!CLIENT_SOLVED.has(lock.type) && lock.type !== 'cipher') assert.ok(!h.text.includes(lock.answer), `${lock.type} hint gives the answer`);
      if (lock.type === 'fuse') assert.ok(h.data.path.length >= lock.params.cols, 'fuse hint path too short');
    }
  }
});

test('every alibi grid has exactly one answer, and it gets bigger with difficulty', async () => {
  const { alibiPuzzle, rng } = await import('../../src/services/locks.js');
  const names = ['Ada', 'Bram', 'Cyril', 'Dora', 'Edith'];
  const perms = (n) => (n === 1 ? [[0]] : perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
  for (const [level, n] of [['easy', 3], ['normal', 4], ['nightmare', 5]]) {
    for (let k = 0; k < 40; k++) {
      const { params, answer } = alibiPuzzle(rng(`a${level}${k}`), n, names, level);
      assert.equal(params.rooms.length, n);
      assert.equal(answer.length, n);
      // re-parse the plain-English statements and count solutions
      const cs = params.clues.map((t) => {
        const s = params.suspects.findIndex((x) => t.startsWith(x) || t.includes(` ${x} `));
        const rs = params.rooms.map((rm, i) => (t.includes(rm) ? i : -1)).filter((i) => i >= 0);
        if (/never left/.test(t)) return (p) => p[s] === rs[0];
        if (/ or /.test(t)) return (p) => rs.includes(p[s]);
        return (p) => p[s] !== rs[0];
      });
      const sols = perms(n).filter((p) => cs.every((f) => f(p)));
      assert.equal(sols.length, 1, `${level} #${k}: ${params.clues.join(' | ')}`);
      assert.equal(sols[0].join(''), answer);
      if (level !== 'easy') assert.ok(!params.clues.some((t) => /never left/.test(t)), 'no free answers above easy');
    }
  }
});
