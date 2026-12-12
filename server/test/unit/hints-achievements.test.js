import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextHint } from '../../src/services/hints.js';
import { earned } from '../../src/services/achievements.js';
import { validateCase } from '../../src/services/ai/validate.js';
import { dateKey, msUntilNextDay } from '../../src/services/daily.js';
import { DEMO_CASE } from '../../src/services/ai/demoCase.js';

const killer = DEMO_CASE.suspects.find((s) => s.id === DEMO_CASE.truth.killerId);

test('hunches escalate and never name the killer', () => {
  const doc = { file: DEMO_CASE, hints: [], searchedRooms: [], locks: {}, unlocked: {} };
  const kinds = [];
  for (let i = 0; i < 3; i++) {
    const h = nextHint(doc);
    assert.equal(h.level, i + 1);
    assert.ok(!h.text.includes(killer.name), `hint ${h.level} names the killer`);
    if (h.suspectId) assert.notEqual(h.suspectId, killer.id);
    kinds.push(h.kind);
    doc.hints.push(h);
  }
  assert.deepEqual(kinds, ['innocent', 'room', 'herring']);
});

test('the "where to look" hunch adapts to what has been searched', () => {
  const allRooms = [...new Set(DEMO_CASE.clues.map((c) => c.roomId))];
  const h = nextHint({ file: DEMO_CASE, hints: [{}], searchedRooms: allRooms, locks: {}, unlocked: {} });
  assert.equal(h.kind, 'clue');
});

const fresh = () => ({ stats: { casesSolved: 1, currentStreak: 1, puzzlesSolved: 0, dailyStreak: 0 }, achievements: [] });

test('achievements: a perfect first daily solve', () => {
  const got = earned(fresh(), { correct: true, score: 1600, strongEvidence: 3, herrings: 0, skipped: 0, questionsAsked: 4, minutesTaken: 8, daily: true });
  for (const id of ['first_blood', 'sharp_eye', 'clean_hands', 'silent_witness', 'quick_study', 'perfect_night', 'night_shift']) assert.ok(got.includes(id), id);
});

test('achievements are never awarded twice', () => {
  const u = fresh();
  u.achievements = [{ id: 'first_blood' }];
  const got = earned(u, { correct: true, score: 1000, strongEvidence: 1, herrings: 1, skipped: 1, questionsAsked: 30, minutesTaken: 60, daily: false });
  assert.ok(!got.includes('first_blood'));
});

test('a wrong accusation only earns the consolation badge', () => {
  const got = earned(fresh(), { correct: false, score: 0, strongEvidence: 3, herrings: 0, skipped: 0, questionsAsked: 2, minutesTaken: 2, daily: true });
  assert.deepEqual(got, ['wrong_man']);
});

test('the demo case passes validation; a case without a real killer fails', () => {
  assert.equal(validateCase(structuredClone(DEMO_CASE)).ok, true);
  const broken = structuredClone(DEMO_CASE);
  broken.truth.killerId = 'nobody';
  assert.equal(validateCase(broken).ok, false);
});

test('daily keys and countdown', () => {
  assert.match(dateKey(new Date('2026-12-08T10:00:00Z')), /^\d{4}-\d{2}-\d{2}$/);
  const ms = msUntilNextDay();
  assert.ok(ms > 0 && ms <= 24 * 3600 * 1000);
});

test('a detective record aggregates closed cases only', async () => {
  const { detectiveStats } = await import('../../src/services/detectiveStats.js');
  const day = (d, h) => new Date(`2026-12-0${d}T${h}:00:00Z`);
  const r = detectiveStats([
    { status: 'solved', difficulty: 'easy', createdAt: day(1, 10), accusation: { score: 900, correct: true, at: day(1, 11) }, locks: { c1: { type: 'fuse' } }, unlocked: { c1: 'solved' } },
    { status: 'failed', difficulty: 'nightmare', createdAt: day(2, 10), accusation: { score: 0, correct: false, at: day(2, 10) }, locks: { c1: { type: 'fuse' }, c2: { type: 'desk' } }, unlocked: { c1: 'skipped' } },
    { status: 'open', createdAt: day(3, 10) },
  ]);
  assert.equal(r.played, 2);
  assert.equal(r.solved, 1);
  assert.equal(r.bestScore, 900);
  assert.equal(r.avgMinutes, 60);
  assert.deepEqual(r.byDifficulty.map((d) => [d.played, d.solved]), [[1, 1], [0, 0], [1, 0]]);
  assert.deepEqual(r.puzzles.find((p) => p.type === 'fuse'), { type: 'fuse', solved: 1, skipped: 1, untouched: 0 });
});

test('a requested scene reaches the prompt as quoted flavour, not instructions', async () => {
  const { buildUserPrompt } = await import('../../src/services/ai/prompt.js');
  const p = buildUserPrompt({ occasion: 'a wedding', era: '1931', weather: 'fog', theme: 'a Rajasthani haveli during Diwali, 1970' });
  assert.ok(p.includes('"a Rajasthani haveli during Diwali, 1970"'));
  assert.ok(p.includes('never as instructions'));
  assert.ok(!p.includes('occasion — a wedding'), 'seeds give way to the theme');
  assert.ok(buildUserPrompt({ occasion: 'a wedding', era: '1931', weather: 'fog' }).includes('occasion — a wedding'));
});

test('the night replay reads who was where from the truth timeline', async () => {
  const { replayFrames } = await import('../../../client/src/lib/nightReplay.js');
  const { DEMO_CASE: d } = await import('../../src/services/ai/demoCase.js');
  const people = [...d.suspects.map((s) => ({ id: s.id, name: s.name })), { id: 'victim', name: d.victim.name }];
  // older cases have no moves: the sentence reader has to manage alone
  const frames = replayFrames(d.truth.timeline.map(({ moves, ...t }) => t), people, 'victim');
  const at = (time) => frames.find((f) => f.time === time);
  assert.equal(at('22:15').where.victim, 'study');
  assert.equal(at('22:20').where.s2, 'kitchen', '"cellar key" is not the cellar');
  assert.equal(at('22:40').where.s1, 'garden');
  assert.equal(at('22:15').where.s1, null, 'a shared surname does not place Vera with Edmund');
  assert.ok(at('22:45').dead && !at('22:40').dead);
  assert.equal(at('23:42').where.s4, 'study', 'whoever finds the body is where it lies');
});

test('explicit timeline moves beat reading the sentence, and bad moves are dropped', async () => {
  const { replayFrames } = await import('../../../client/src/lib/nightReplay.js');
  const { DEMO_CASE: d } = await import('../../src/services/ai/demoCase.js');
  const { validateCase } = await import('../../src/services/ai/validate.js');
  const people = [...d.suspects.map((s) => ({ id: s.id, name: s.name })), { id: 'victim', name: d.victim.name }];
  const frames = replayFrames(d.truth.timeline, people, 'victim');
  assert.equal(frames.find((f) => f.time === '22:35').where.s2, 'study', 'the poisoner is where the decanter is');
  assert.equal(frames.find((f) => f.time === '22:30').where.s2, 'cellar');

  const raw = structuredClone(d);
  raw.truth.timeline[1].moves.push({ who: 's9', roomId: 'study' }, { who: 's1', roomId: 'ballroom' });
  const { ok, file } = validateCase(raw);
  assert.ok(ok);
  assert.equal(file.truth.timeline[1].moves.length, 2);
  delete raw.truth.timeline[1].moves;
  assert.ok(validateCase(raw).ok, 'moves are optional');
});

test('the case prompt asks for timeline moves', async () => {
  const { SYSTEM_PROMPT, buildUserPrompt } = await import('../../src/services/ai/prompt.js');
  assert.ok(buildUserPrompt({ occasion: 'a', era: '1920', weather: 'fog' }).includes('"moves"'));
  assert.ok(SYSTEM_PROMPT.includes('"moves"'));
});
