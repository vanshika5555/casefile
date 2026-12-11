import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreAccusation } from '../../src/services/scoring.js';
import { DIFFICULTIES } from '../../src/services/difficulty.js';
import { DEMO_CASE } from '../../src/services/ai/demoCase.js';

const killer = DEMO_CASE.truth.killerId;
const genuine = DEMO_CASE.clues.filter((c) => c.pointsTo === killer && !c.redHerring).map((c) => c.id);
const herring = DEMO_CASE.clues.find((c) => c.redHerring).id;
const innocent = DEMO_CASE.suspects.find((s) => s.id !== killer).id;
const quiet = { questionsAsked: 5, roomsSearched: 3 };

test('wrong suspect scores zero whatever the evidence', () => {
  const r = scoreAccusation(DEMO_CASE, { suspectId: innocent, evidence: genuine }, quiet);
  assert.equal(r.correct, false);
  assert.equal(r.score, 0);
});

test('right suspect: base + evidence', () => {
  const r = scoreAccusation(DEMO_CASE, { suspectId: killer, evidence: genuine.slice(0, 2) }, quiet);
  assert.equal(r.correct, true);
  assert.equal(r.score, 1000 + 2 * 150);
});

test('red herrings, waste, skipped puzzles and hunches cost points', () => {
  const r = scoreAccusation(
    DEMO_CASE,
    { suspectId: killer, evidence: [genuine[0], herring] },
    { questionsAsked: 20, roomsSearched: 6, puzzlesSolved: 1, puzzlesSkipped: 2, hintsUsed: 1 }
  );
  // 1000 +150 −100 −75 (5 extra q) −80 (2 extra rooms) +40 −150 −100
  assert.equal(r.score, 685);
  assert.ok(r.breakdown.some((b) => /hunch/.test(b.label)));
});

test('a correct accusation never scores below 100', () => {
  const r = scoreAccusation(DEMO_CASE, { suspectId: killer, evidence: [herring] }, { questionsAsked: 200, roomsSearched: 6, puzzlesSkipped: 5, hintsUsed: 3 });
  assert.equal(r.score, 100);
});

test('difficulty changes allowances and multiplies the total', () => {
  const play = { questionsAsked: 12, roomsSearched: 4 };
  const ev = { suspectId: killer, evidence: genuine.slice(0, 1) };
  const normal = scoreAccusation(DEMO_CASE, ev, play, DIFFICULTIES.normal).score;
  const nightmare = scoreAccusation(DEMO_CASE, ev, play, DIFFICULTIES.nightmare);
  const easy = scoreAccusation(DEMO_CASE, ev, play, DIFFICULTIES.easy).score;
  assert.equal(normal, 1150);
  // nightmare: 2 extra questions (−30), 1 extra room (−40) → 1080 × 1.5
  assert.equal(nightmare.score, 1620);
  assert.ok(nightmare.breakdown.some((b) => b.label.startsWith('Nightmare')));
  assert.equal(easy, Math.round(1150 * 0.75));
});

test('naming the weapon and the real motive earns a bonus, only with the right killer', async () => {
  const { deductionOptions } = await import('../../src/services/deduction.js');
  const o = deductionOptions('case-1', DEMO_CASE);
  assert.equal(o.weapons.length, 4);
  assert.equal(o.motives.length, 4);
  assert.deepEqual(deductionOptions('case-1', DEMO_CASE), o, 'options are stable for a case');
  const play = { questionsAsked: 5, roomsSearched: 3 };
  const base = scoreAccusation(DEMO_CASE, { suspectId: killer, evidence: [] }, play).score;
  const both = scoreAccusation(DEMO_CASE, { suspectId: killer, evidence: [] }, { ...play, weaponRight: true, motiveRight: true }).score;
  assert.equal(both - base, 300);
  assert.equal(scoreAccusation(DEMO_CASE, { suspectId: innocent, evidence: [] }, { ...play, weaponRight: true, motiveRight: true }).score, 0);
});
