/**
 * Detective's hunches: three escalating hints, each costing points.
 *  1. rules out one innocent suspect
 *  2. says where the case-breaking evidence is (an unsearched room, a locked exhibit, or a found clue)
 *  3. exposes a red herring
 * Deterministic for a given case state, and never names the killer.
 */
const ROOM_NAMES = { study: 'the study', hallway: 'the hallway', kitchen: 'the kitchen', library: 'the library', garden: 'the garden', cellar: 'the cellar' };
const room = (id) => ROOM_NAMES[id] || id;

export function nextHint(doc) {
  const f = doc.file;
  const killer = f.truth.killerId;
  const level = (doc.hints?.length || 0) + 1;
  const searched = new Set(doc.searchedRooms || []);
  const locks = doc.locks || {};
  const unlocked = doc.unlocked || {};

  if (level === 1) {
    // the innocent whose secret looks guiltiest — ruling them out saves the most time
    const innocent = f.suspects.filter((s) => s.id !== killer);
    const herringTargets = new Set(f.clues.filter((c) => c.redHerring).map((c) => c.pointsTo));
    const pick = innocent.find((s) => herringTargets.has(s.id)) || innocent[0];
    return { level, kind: 'innocent', suspectId: pick.id, text: `${pick.name} didn't do it. Whatever they're hiding, it isn't murder.` };
  }

  if (level === 2) {
    const genuine = f.clues.filter((c) => c.pointsTo === killer && !c.redHerring).sort((a, b) => a.id.localeCompare(b.id));
    const hidden = genuine.find((c) => !searched.has(c.roomId));
    if (hidden) return { level, kind: 'room', roomId: hidden.roomId, text: `Search ${room(hidden.roomId)}. Something in there breaks this case open.` };
    const locked = genuine.find((c) => locks[c.id] && !unlocked[c.id]);
    if (locked) return { level, kind: 'locked', clueId: locked.id, text: `Exhibit ${locked.id.toUpperCase()} is worth the trouble. Open it.` };
    const found = genuine[0];
    return { level, kind: 'clue', clueId: found.id, text: `Of everything you've found, “${found.title}” matters most.` };
  }

  const herring = f.clues.filter((c) => c.redHerring).sort((a, b) => Number(searched.has(b.roomId)) - Number(searched.has(a.roomId)))[0];
  if (herring) return { level, kind: 'herring', clueId: herring.id, text: `Don't trust “${herring.title}”. It's a red herring.` };
  const innocent = f.suspects.filter((s) => s.id !== killer && s.id !== doc.hints?.[0]?.suspectId)[0];
  return { level, kind: 'innocent', suspectId: innocent.id, text: `${innocent.name} didn't do it either.` };
}
