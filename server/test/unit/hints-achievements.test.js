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
