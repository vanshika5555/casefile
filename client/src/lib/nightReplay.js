/**
 * Turn the truth timeline (free text written by the AI) into where everyone was
 * after each event. Pure heuristics: a clause that names people and a room puts
 * them in the last room it names ("leaves the library for the garden" → garden);
 * a clause with no name carries the people from the clause before it.
 */
export const REPLAY_ROOMS = ['study', 'library', 'hallway', 'kitchen', 'garden', 'cellar'];
const ROOM_RE = /\b(study|hallway|hall|kitchen|library|garden|cellar)\b(?!\s+(?:key|keys))/gi;
const TITLES = new Set(['dr', 'dr.', 'mr', 'mr.', 'mrs', 'mrs.', 'miss', 'ms', 'ms.', 'lord', 'lady', 'sir', 'captain', 'colonel', 'major', 'reverend', 'rev.', 'father', 'madame', 'professor']);
const DEATH_RE = /\b(dies|died|dead|killed|murdered|collapses|stabbed|strangled|body is found|is found)\b/i;

const FOUND_RE = /\b(body|finds|found|discovers|discovered)\b/i;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const words = (name) => name.split(/\s+/).filter((w) => !TITLES.has(w.toLowerCase()) && w.length > 2);

// a shared surname ("Blackwood") names nobody in particular, so only unique words count
function aliases(name, shared) {
  return [...new Set([name, words(name).join(' '), ...words(name).filter((w) => !shared.has(w.toLowerCase()))])].filter((w) => w.length > 2);
}

/** people: [{ id, name }]. Returns one frame per event: { where: {id: room|null}, moved: [ids], rooms: [rooms], dead: bool } */
export function replayFrames(timeline, people, victimId) {
  const count = {};
  for (const p of people) for (const w of new Set(words(p.name).map((x) => x.toLowerCase()))) count[w] = (count[w] || 0) + 1;
  const shared = new Set(Object.keys(count).filter((w) => count[w] > 1));
  const pats = people.map((p) => ({ id: p.id, re: new RegExp(`\\b(${aliases(p.name, shared).map(esc).join('|')})\\b`, 'i') }));
  const where = Object.fromEntries(people.map((p) => [p.id, null]));
  let dead = false;
  return timeline.map((t) => {
    const moved = [];
    const rooms = new Set();
    let carry = [];
    // newer cases say exactly who moved where; trust that over reading the sentence
    const told = new Set();
    for (const m of t.moves || []) {
      if (!(m.who in where) || !REPLAY_ROOMS.includes(m.roomId)) continue;
      told.add(m.who);
      rooms.add(m.roomId);
      if (where[m.who] !== m.roomId) moved.push(m.who);
      where[m.who] = m.roomId;
    }
    for (const clause of t.event.split(/[.;]\s+|\.$/).filter(Boolean)) {
      let who = pats.filter((p) => p.re.test(clause)).map((p) => p.id);
      if (!who.length) who = carry;
      const found = [...clause.matchAll(ROOM_RE)].map((m) => (m[1].toLowerCase() === 'hall' ? 'hallway' : m[1].toLowerCase()));
      // "...and the body is found": whoever found it is standing where the victim lies
      if (!found.length && victimId && where[victimId] && FOUND_RE.test(clause)) found.push(where[victimId]);
      if (found.length) {
        const room = found.at(-1);
        rooms.add(room);
        for (const id of who.filter((x) => !told.has(x))) {
          if (where[id] !== room) moved.push(id);
          where[id] = room;
        }
      }
      if (victimId && DEATH_RE.test(clause) && (who.includes(victimId) || /\b(dies|died)\b/i.test(clause))) dead = true;
      carry = who;
    }
    return { time: t.time, event: t.event, where: { ...where }, moved: [...new Set(moved)], rooms: [...rooms], dead };
  });
}
