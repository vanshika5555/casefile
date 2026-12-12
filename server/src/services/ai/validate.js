import { caseSchema } from './schema.js';
import { availablePortraits, portraitById, ROOM_IDS } from '../../data/catalog.js';

/** pick the closest unused portrait of the right gender */
function bestPortrait(person, used) {
  const pool = availablePortraits().filter((p) => p.gender === person.gender && !used.has(p.id));
  if (!pool.length) return null;
  pool.sort((a, b) => Math.abs(a.age - person.age) - Math.abs(b.age - person.age));
  return pool[0].id;
}

/**
 * Validate an AI-written case. Returns { ok, file, errors }.
 * Small problems (portraits, room ids) are repaired; story-breaking ones are reported
 * so the generator can retry with the errors as feedback.
 */
export function validateCase(raw) {
  const parsed = caseSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.slice(0, 12).map((i) => `${i.path.join('.')}: ${i.message}`) };
  }
  const file = parsed.data;
  const errors = [];

  // suspects
  const ids = file.suspects.map((s) => s.id);
  if (new Set(ids).size !== ids.length) errors.push('suspect ids must be unique');
  if (!ids.includes(file.truth.killerId)) errors.push(`truth.killerId "${file.truth.killerId}" is not a suspect id`);

  // rooms — repair unknown ids rather than fail
  const fixRoom = (r) => (ROOM_IDS.includes(r) ? r : ROOM_IDS.find((id) => r.toLowerCase().includes(id)) || 'study');
  file.victim.foundIn = fixRoom(file.victim.foundIn);
  file.clues.forEach((c) => (c.roomId = fixRoom(c.roomId)));
  // timeline moves — keep only real people and real rooms; never fail a case over them
  for (const t of file.truth.timeline) {
    if (!t.moves) continue;
    t.moves = t.moves.filter((m) => (ids.includes(m.who) || m.who === 'victim') && ROOM_IDS.includes(m.roomId));
  }

  // clues must make the case solvable
  file.clues.forEach((c) => {
    if (c.pointsTo && !ids.includes(c.pointsTo)) c.pointsTo = null;
  });
  const toKiller = file.clues.filter((c) => c.pointsTo === file.truth.killerId && !c.redHerring).length;
  if (toKiller < 2) errors.push('at least 2 non-red-herring clues must point to the killer');
  if (!file.clues.some((c) => c.redHerring)) errors.push('include at least 1 red-herring clue pointing at an innocent suspect');
  const clueIds = file.clues.map((c) => c.id);
  if (new Set(clueIds).size !== clueIds.length) errors.push('clue ids must be unique');

  // portraits — repair: unique, available, right gender
  const used = new Set();
  for (const person of [file.victim, ...file.suspects]) {
    const p = portraitById(person.portraitId);
    const fits = p && p.available && p.gender === person.gender && !used.has(p.id);
    person.portraitId = fits ? p.id : bestPortrait(person, used);
    if (person.portraitId) used.add(person.portraitId);
  }

  return errors.length ? { ok: false, errors } : { ok: true, file };
}
