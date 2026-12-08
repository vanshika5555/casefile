import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateLocks, publicLock, checkAnswer, PUZZLE_TYPES, CLIENT_SOLVED } from '../../src/services/locks.js';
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
      if (!CLIENT_SOLVED.has(lock.type)) assert.ok(!json.includes(`"${lock.answer}"`) || lock.type === 'cipher', `${lock.type} leaks its answer`);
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
