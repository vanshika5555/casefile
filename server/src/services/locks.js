/**
 * Puzzle locks on evidence. About half the clues in each case are locked behind a
 * mini-game. Locks are generated deterministically from the case id, so they are
 * stable, and the answers stay server-side.
 */

// small seeded RNG (mulberry32)
export function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353), (h = (h << 13) | (h >>> 19));
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const shuffle = (arr, r) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * A whorl fingerprint as SVG path strings (100×100 box). The shape comes from
 * shapeSeed; jitterSeed adds tiny ridge noise, so the same finger drawn twice
 * never produces identical strings and has to be matched by eye.
 */
export function fingerprintPaths(shapeSeed, jitterSeed) {
  const s = rng(`fp-${shapeSeed}`);
  const j = rng(`jit-${jitterSeed}`);
  const cx = 50 + (s() - 0.5) * 8;
  const cy = 52 + (s() - 0.5) * 8;
  const a2 = 0.08 + s() * 0.18, p2 = s() * 6.28;
  const a3 = s() * 0.12, p3 = s() * 6.28;
  const stretch = 1.1 + s() * 0.35;
  const gaps = Array.from({ length: 3 }, () => ({ at: s() * 6.28, ring: 2 + Math.floor(s() * 11) }));
  const paths = [];
  for (let ring = 1; ring <= 13; ring++) {
    const base = 3.2 * ring;
    let d = '';
    let pen = false;
    for (let k = 0; k <= 48; k++) {
      const t = (k / 48) * Math.PI * 2;
      const inGap = gaps.some((g) => g.ring === ring && Math.abs(((t - g.at + 9.42) % 6.28) - 3.14) < 0.35);
      if (inGap) {
        pen = false;
        continue;
      }
      const r = base * (1 + a2 * Math.sin(2 * t + p2) + a3 * Math.sin(3 * t + p3)) + (j() - 0.5) * 0.9;
      const x = (cx + r * Math.cos(t)).toFixed(1);
      const y = (cy + r * Math.sin(t) * stretch).toFixed(1);
      d += `${pen ? 'L' : 'M'}${x} ${y} `;
      pen = true;
    }
    paths.push(d.trim());
  }
  return paths;
}

export const PUZZLE_TYPES = ['code', 'cipher', 'slider', 'fingerprint', 'flashlight', 'fuse', 'memory', 'morse', 'musicbox', 'letter', 'hidden', 'desk', 'spot', 'shelf', 'alibi'];
// skill puzzles, verified client-side
export const CLIENT_SOLVED = new Set(['slider', 'flashlight', 'fuse', 'memory', 'musicbox', 'letter', 'hidden', 'spot']);

const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
const MORSE_WORDS = ['GRAVE', 'BLOOD', 'KNIFE', 'TOMB', 'CRYPT', 'HELP', 'LIAR', 'POISON', 'GUILT', 'SHADOW', 'DEAD', 'WATCH', 'RUN', 'CELLAR', 'NOOSE'];

const N = 1, E = 2, S = 4, W = 8;
const dirBit = (dr, dc) => (dr === -1 ? N : dr === 1 ? S : dc === 1 ? E : W);
/** a rotate-the-tiles circuit: one guaranteed route from the left edge to the right edge */
function fuseBoard(r, rows = 4, cols = 5) {
  const tiles = Array(rows * cols).fill(0);
  const startRow = Math.floor(r() * rows);
  let row = startRow, from = W;
  for (let c = 0; c < cols; c++) {
    // wander up or down inside this column, then step right
    const target = Math.floor(r() * rows);
    while (true) {
      const next = row === target ? null : row < target ? 1 : -1;
      const out = next === null ? E : dirBit(next, 0);
      tiles[row * cols + c] |= from | out;
      if (next === null) break;
      row += next;
      from = dirBit(-next, 0);
    }
    from = W;
  }
  const endRow = row;
  const shapes = [N | S, N | E, N | E | S, N | E]; // straight, corner, T, corner
  for (let i = 0; i < tiles.length; i++) if (!tiles[i]) tiles[i] = shapes[Math.floor(r() * shapes.length)];
  let rot = tiles.map(() => Math.floor(r() * 4));
  if (rot.every((x) => x === 0)) rot = rot.map(() => 1);
  return { rows, cols, startRow, endRow, tiles, rot };
}

const LETTERS = [
  (v) => ['If you are reading this,', 'then I was right to be afraid.', 'Someone in this house', 'wants me gone before morning.', 'Do not trust the quiet ones.', `— ${v}`],
  (v) => ['I know what you took.', 'I have the proof locked away', 'and tonight I will say it', 'in front of all of them.', 'Let them try to stop me.', `— ${v}`],
  (v) => ['Burn this once you read it.', 'Meet me where no one walks', 'after the clocks strike late.', 'Come alone. Tell no one.', 'Bring what you promised.', `— ${v}`],
  (v) => ['They smile at dinner', 'and count the days until the will.', 'I have changed it again.', 'Let them find out the hard way.', 'The lawyer comes at nine.', `— ${v}`],
];

/* difficulty knobs for the mini-games themselves */
export const LEVELS = {
  easy: { alibi: 3, diffs: 3, shelfRiddle: 0, books: 10, fuse: [3, 4], faces: 4, morseMax: 4, notes: 4, strips: 4, slider: 3, spots: 2, beam: 1.4, hidden: 3, hiddenSize: 0.075, hiddenAlpha: 0.8, deskObjects: 3, bookPages: 3 },
  normal: { alibi: 4, diffs: 5, shelfRiddle: 1, books: 14, fuse: [4, 5], faces: 5, morseMax: 5, notes: 6, strips: 5, slider: 3, spots: 3, beam: 1, hidden: 5, hiddenSize: 0.055, hiddenAlpha: 0.6, deskObjects: 5, bookPages: 5 },
  nightmare: { alibi: 5, diffs: 7, shelfRiddle: 2, books: 18, fuse: [5, 6], faces: 6, morseMax: 9, notes: 8, strips: 6, slider: 4, spots: 4, beam: 0.75, hidden: 6, hiddenSize: 0.042, hiddenAlpha: 0.42, deskObjects: 5, bookPages: 7 },
};

const HIDDEN_ITEMS = ['key', 'ring', 'knife', 'glasses', 'watch', 'feather', 'skull', 'candle', 'coin', 'bottle', 'scissors', 'spoon'];
export const HIDDEN_NAMES = { key: 'a brass key', ring: 'a wedding ring', knife: 'a small knife', glasses: 'reading glasses', watch: 'a pocket watch', feather: 'a quill feather', skull: 'a tiny skull', candle: 'a candle stub', coin: 'an old coin', bottle: 'a poison bottle', scissors: 'scissors', spoon: 'a silver spoon' };

const BOOK_TITLES = [
  'The Silent Heir', 'A Study in Ash', 'Bleak Harbour', 'The Glass Key', 'Letters to Nobody', 'Night at Thornfield', 'The Last Tenant', 'Salt and Iron',
  'The Widow\'s Ledger', 'Gaslight Sonnets', 'The Hollow Hours', 'Crimson Ivy', 'A Grave Matter', 'Under the Stair', 'The Ninth Guest', 'Moth and Candle',
  'The Drowned Bell', 'Ravenmoor', 'A House of Clocks', 'The Velvet Rope', 'Cold Supper', 'The Quiet Room',
];
const BOOK_COLORS = ['red', 'green', 'blue', 'black', 'brown'];

function shelfPuzzle(r, L) {
  const n = L.books;
  const perShelf = Math.ceil(n / 2);
  const titles = shuffle(BOOK_TITLES, r).slice(0, n);
  const books = titles.map((title, i) => ({
    title,
    color: BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)],
    shelf: i < perShelf ? 0 : 1,
    w: 22 + Math.floor(r() * 3) * 8, // 22, 30 or 38
    flip: false,
  }));
  const shelfName = ['top', 'bottom'];
  let answer;
  let riddle;
  if (L.shelfRiddle === 0) {
    answer = Math.floor(r() * n);
    books[answer].flip = true;
    riddle = 'Pull the only book shelved upside down.';
  } else if (L.shelfRiddle === 1) {
    // a candle sits on a shelf; count from it
    const shelf = Math.floor(r() * 2);
    const row = books.map((b, i) => i).filter((i) => books[i].shelf === shelf);
    const candleAfter = 2 + Math.floor(r() * (row.length - 4)); // candle stands after this many books
    const steps = 1 + Math.floor(r() * 2);
    const left = r() < 0.5 && candleAfter - steps >= 0;
    answer = left ? row[candleAfter - steps] : row[candleAfter + steps - 1];
    const nth = ['', 'first', 'second', 'third'][steps];
    riddle = `On the ${shelfName[shelf]} shelf, pull the ${nth} book to the ${left ? 'left' : 'right'} of the candle.`;
    return { params: { books, candle: { shelf, after: candleAfter } }, answer, riddle };
  } else {
    // a unique combination: the thinnest book of a colour on one shelf
    for (let tries = 0; tries < 50; tries++) {
      const shelf = Math.floor(r() * 2);
      const color = BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)];
      const pool = books.map((b, i) => i).filter((i) => books[i].shelf === shelf && books[i].color === color);
      if (pool.length < 2) continue;
      const thin = Math.min(...pool.map((i) => books[i].w));
      const thinnest = pool.filter((i) => books[i].w === thin);
      if (thinnest.length !== 1) continue;
      answer = thinnest[0];
      riddle = `On the ${shelfName[shelf]} shelf, of all the ${color} books, pull the thinnest.`;
      break;
    }
    if (answer === undefined) {
      answer = Math.floor(r() * n);
      books[answer].flip = true;
      riddle = 'One book was put back in a hurry, upside down. Pull it.';
    }
  }
  return { params: { books }, answer, riddle };
}

/** two copies of a room; the right one has been tampered with */
function spotPuzzle(r, L, roomId) {
  const icons = shuffle(['key', 'ring', 'knife', 'glasses', 'watch', 'feather', 'skull', 'candle', 'coin', 'bottle', 'scissors', 'spoon'], r);
  const cells = shuffle(Array.from({ length: 24 }, (_, k) => k), r);
  const count = L.diffs + 3;
  const items = icons.slice(0, count).map((id, k) => ({
    id,
    x: ((cells[k] % 6) + 0.25 + r() * 0.5) / 6,
    y: 0.1 + ((Math.floor(cells[k] / 6) + 0.25 + r() * 0.5) / 4) * 0.82,
    rot: Math.round(r() * 360),
    s: 0.05,
  }));
  const kinds = ['gone', 'swap', 'red', 'turn'];
  const diffs = items.slice(0, L.diffs).map((it, k) => ({ i: k, kind: kinds[Math.floor(r() * kinds.length)], to: icons[count + (k % (icons.length - count))] }));
  // a missing item in the right copy can also be an extra one: flip half of the "gone" ones
  diffs.forEach((d) => { if (d.kind === 'gone' && r() < 0.5) d.kind = 'extra'; });
  return { roomId, items: shuffle(items.map((it, k) => ({ ...it, k })), r), diffs };
}

const DESK_WORDS = ['ASHES', 'RAVEN', 'MIDNIGHT', 'LANTERN', 'THORN', 'VELVET', 'HOLLOW', 'EMBER', 'WIDOW', 'CROWN', 'MARROW', 'SILENCE', 'ORCHID', 'CINDER', 'GALLOWS', 'FROST'];
const DESK_OBJECTS = ['book', 'photo', 'envelope', 'drawer', 'painting'];
export const ALIBI_ROOMS = ['the study', 'the hallway', 'the kitchen', 'the library', 'the garden', 'the cellar'];

function permutations(n) {
  if (n === 1) return [[0]];
  const out = [];
  for (const p of permutations(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return out;
}
const fits = (perm, c) => (c.k === 'is' ? perm[c.s] === c.r : c.k === 'not' ? perm[c.s] !== c.r : c.rs.includes(perm[c.s]));

/** who was where: a logic grid with exactly one answer. perm[suspect] = room index */
export function alibiPuzzle(r, n, names, level) {
  const rooms = shuffle(ALIBI_ROOMS, r).slice(0, n);
  const all = permutations(n);
  const truth = all[Math.floor(r() * all.length)];
  const pool = [];
  for (let s = 0; s < n; s++)
    for (let rm = 0; rm < n; rm++) {
      if (truth[s] === rm) {
        if (level === 'easy') pool.push({ k: 'is', s, r: rm });
      } else {
        pool.push({ k: 'not', s, r: rm });
        if (level !== 'easy') pool.push({ k: 'or', s, rs: r() < 0.5 ? [truth[s], rm] : [rm, truth[s]] });
      }
    }
  const order = shuffle(pool, r);
  const left = (cs) => all.filter((p) => cs.every((c) => fits(p, c))).length;
  const chosen = [];
  for (const c of order) {
    if (left(chosen) === 1) break;
    if (left([...chosen, c]) < left(chosen)) chosen.push(c);
  }
  // drop anything the others already imply, so every statement matters
  for (let i = chosen.length - 1; i >= 0; i--) {
    const without = chosen.filter((_, k) => k !== i);
    if (left(without) === 1) chosen.splice(i, 1);
  }
  const say = (c) => {
    const who = names[c.s];
    if (c.k === 'is') return `${who} never left ${rooms[c.r]}.`;
    if (c.k === 'not') return r() < 0.5 ? `Nobody saw ${who} in ${rooms[c.r]}.` : `${who} was not in ${rooms[c.r]}.`;
    return `${who} was in ${rooms[c.rs[0]]} or ${rooms[c.rs[1]]}.`;
  };
  return { params: { suspects: names.slice(0, n), rooms, clues: shuffle(chosen, r).map(say) }, answer: truth.join('') };
}

export const DESK_NAMES = { book: 'the book', photo: 'the photograph', envelope: 'the envelope', drawer: 'the desk drawer', painting: 'the painting' };
const DESK_RIDDLES = {
  book: ['Read the last page of the book on the desk.', 'The answer is written where the story ends.', 'Where every tale falls silent, the word waits.'],
  photo: ['Turn the photograph over.', 'A face hides the word on its other side.', 'Smiles keep their secrets behind them.'],
  envelope: ['Open the envelope and read the letter.', 'The answer was sealed and never sent.', 'Words that never reached their reader.'],
  drawer: ['Look under the false bottom of the drawer.', 'The drawer is deeper than it looks.', 'Beneath what is kept, something is hidden.'],
  painting: ['Look behind the painting.', 'The wall behind the portrait remembers.', 'Where the old man watches, look past him.'],
};
const BOOK_LINES = [
  'The house was quiet the night it happened.',
  'No one heard the door. Everyone heard the scream.',
  'The candles burned down to nothing.',
  'Some names are written only once.',
  'The clock in the hall stopped at the worst hour.',
  'Rain filled the footprints by morning.',
  'Every guest had a reason to lie.',
  'A letter was burned, but not all of it.',
];

const caesar = (text, k) =>
  text.toUpperCase().replace(/[A-Z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + k) % 26) + 65));

function codeSources(file) {
  const out = [];
  const t = /^(\d{1,2}):(\d{2})/.exec(file.victim.timeFound || '');
  if (t) out.push({ answer: t[1].padStart(2, '0') + t[2], hint: 'Scratched into the wood beside it: “the minute they found him.”' });
  if (/^\d{4}$/.test(String(file.setting.era))) out.push({ answer: String(file.setting.era), hint: 'Engraved on the lid: “the year this house fell.”' });
  out.push({ answer: String(file.victim.age).padStart(4, '0'), hint: `A tag on the key ring reads: “as many years as ${file.victim.name.split(' ')[0]} lived.” (four digits)` });
  return out;
}

/** build the locks for a case: { [clueId]: { type, prompt, params, answer } } */
export function generateLocks(caseId, file, lockDelta = 0, level = 'normal', { only = null } = {}) {
  const L = LEVELS[level] || LEVELS.normal;
  const r = rng(String(caseId));
  const clues = [...file.clues].sort((a, b) => a.id.localeCompare(b.id));
  const lockCount = Math.min(clues.length - 1, Math.max(2, Math.min(6, Math.max(3, Math.ceil(clues.length * 0.6))) + lockDelta));
  const chosen = only ? [clues.find((c) => c.roomId) || clues[0]] : shuffle(clues, r).slice(0, lockCount);
  const types = shuffle(PUZZLE_TYPES, r);
  const codes = codeSources(file);
  const faces = [...new Set([file.victim.portraitId, ...file.suspects.map((x) => x.portraitId)].filter(Boolean))];
  const victimFirst = file.victim.name.split(' ')[0];
  const locks = {};

  chosen.forEach((clue, i) => {
    let type = only || types[i % types.length];
    if (type === 'code' && !codes.length) type = 'cipher';
    if (type === 'memory' && faces.length < 4) type = 'morse';
    if ((type === 'hidden' || type === 'spot') && !clue.roomId) type = 'desk';
    if (type === 'alibi' && file.suspects.length < 3) type = 'shelf';
    const seed = Math.floor(r() * 1e9);

    if (type === 'code') {
      const src = codes.shift();
      locks[clue.id] = { type, prompt: `A locked box. ${src.hint}`, params: { digits: 4 }, answer: src.answer };
    } else if (type === 'cipher') {
      const k = 3 + Math.floor(r() * 9);
      locks[clue.id] = {
        type,
        prompt: 'A folded note written in a simple shifted-letter code. Turn the wheel until it reads true.',
        params: { text: caesar(clue.title, k) },
        answer: String((26 - k) % 26),
      };
    } else if (type === 'fingerprint') {
      const seeds = Array.from({ length: 4 }, () => Math.floor(r() * 1e9));
      const correct = Math.floor(r() * 4);
      locks[clue.id] = {
        type,
        prompt: 'A partial print was lifted from the scene. Which of these four belongs to the same hand?',
        // only seeds are stored; the prints are drawn when sent (see publicLock)
        params: { seeds, jitter: seed, rotations: [Math.floor(r() * 4) * 90, ...seeds.map(() => Math.floor(r() * 4) * 90)] },
        answer: String(correct),
      };
    } else if (type === 'fuse') {
      locks[clue.id] = { type, prompt: 'The fuse box is dead. Turn the burnt tiles until the current runs from the left terminal to the right.', params: fuseBoard(r, L.fuse[0], L.fuse[1]), answer: 'solved' };
    } else if (type === 'memory') {
      locks[clue.id] = { type, prompt: 'A drawer of photographs, face down. Match every pair before the candle burns out.', params: { faces: faces.slice(0, L.faces), seed }, answer: 'solved' };
    } else if (type === 'morse') {
      const pool = MORSE_WORDS.filter((w) => w.length <= L.morseMax && (level !== 'nightmare' || w.length >= 5));
      const word = pool[Math.floor(r() * pool.length)];
      locks[clue.id] = {
        type,
        prompt: 'Something is tapping inside the wall. Long and short. Write down what it spells.',
        params: { code: word.split('').map((ch) => MORSE[ch]), chart: MORSE },
        answer: word,
      };
    } else if (type === 'musicbox') {
      const seq = Array.from({ length: L.notes }, () => Math.floor(r() * 5));
      locks[clue.id] = { type, prompt: 'A music box plays a broken tune. Play it back, note for note, and the false bottom opens.', params: { seq }, answer: 'solved' };
    } else if (type === 'letter') {
      const full = LETTERS[Math.floor(r() * LETTERS.length)](victimFirst);
      const lines = [...full.slice(0, L.strips - 1), full.at(-1)];
      let order = shuffle(lines.map((_, k) => k), r);
      if (order.every((v, k) => v === k)) order = [...order.slice(1), order[0]];
      locks[clue.id] = { type, prompt: 'A letter, torn into strips and stuffed in the grate. Put the strips back in order.', params: { strips: order.map((k) => ({ k, text: lines[k] })) }, answer: 'solved' };
    } else if (type === 'slider') {
      locks[clue.id] = { type, prompt: 'A photograph torn into pieces. Put it back together.', params: { roomId: clue.roomId, seed, size: L.slider }, answer: 'solved' };
    } else if (type === 'hidden') {
      const pick = shuffle(HIDDEN_ITEMS, r);
      const targets = pick.slice(0, L.hidden);
      const decoys = pick.slice(L.hidden, L.hidden + 3);
      // spread items over a jittered grid so nothing overlaps
      const cells = shuffle(Array.from({ length: 24 }, (_, k) => k), r);
      const place = (id, k) => ({ id, x: ((cells[k] % 6) + 0.2 + r() * 0.6) / 6, y: 0.12 + ((Math.floor(cells[k] / 6) + 0.2 + r() * 0.6) / 4) * 0.8, rot: Math.round(r() * 360), s: L.hiddenSize * (0.85 + r() * 0.3) });
      const items = [...targets, ...decoys].map(place);
      locks[clue.id] = {
        type,
        prompt: `Things were left behind in ${clue.roomId === 'cellar' ? 'the dark of the cellar' : 'this room'}. Find every object on the list.`,
        params: { roomId: clue.roomId, items, find: targets, alpha: L.hiddenAlpha },
        answer: 'solved',
      };
    } else if (type === 'spot') {
      locks[clue.id] = {
        type,
        prompt: 'Two photographs of the same room, taken an hour apart. Someone moved things. Find every difference.',
        params: { ...spotPuzzle(r, L, clue.roomId), alpha: Math.max(0.55, L.hiddenAlpha) },
        answer: 'solved',
      };
    } else if (type === 'alibi') {
      const n = Math.min(L.alibi, file.suspects.length);
      const p = alibiPuzzle(r, n, file.suspects.map((x) => x.name), level);
      locks[clue.id] = {
        type,
        prompt: 'The clock in the hall stopped at the moment of the scream. Put every suspect in exactly one room, one person to a room.',
        params: p.params,
        answer: p.answer,
      };
    } else if (type === 'shelf') {
      const p = shelfPuzzle(r, L);
      locks[clue.id] = { type, prompt: `A bookcase. One of these books opens something. ${p.riddle}`, params: p.params, answer: String(p.answer) };
    } else if (type === 'desk') {
      const objs = shuffle(DESK_OBJECTS, r).slice(0, L.deskObjects);
      const target = objs[Math.floor(r() * objs.length)];
      const words = shuffle(DESK_WORDS, r);
      const pages = shuffle(BOOK_LINES, r).slice(0, L.bookPages - 1);
      const objects = objs.map((kind, k) => {
        const word = words[k];
        if (kind === 'book') return { kind, pages: [...pages, `…and the last word she wrote was ${word}.`] };
        if (kind === 'photo') return { kind, back: `${word} — ${1900 + Math.floor(r() * 50)}` };
        if (kind === 'envelope') return { kind, letter: `My dear, if anything happens, remember: ${word}.` };
        if (kind === 'drawer') return { kind, note: word };
        return { kind, behind: word };
      });
      const tier = level === 'easy' ? 0 : level === 'nightmare' ? 2 : 1;
      locks[clue.id] = {
        type,
        prompt: `A writing desk, left exactly as it was. ${DESK_RIDDLES[target][tier]}`,
        params: { objects },
        answer: words[objs.indexOf(target)],
        target,
      };
    } else {
      const spots = Array.from({ length: L.spots }, () => ({ x: 0.1 + r() * 0.8, y: 0.15 + r() * 0.7 }));
      locks[clue.id] = { type: 'flashlight', prompt: `Something glints in the dark. Find all ${['', 'one', 'two', 'three', 'four'][L.spots]}.`, params: { roomId: clue.roomId, spots, beam: L.beam }, answer: 'solved' };
    }
  });
  return locks;
}

/** check an answer. Returns true/false. */
export function checkAnswer(lock, answer) {
  if (CLIENT_SOLVED.has(lock.type)) return answer === 'solved';
  return String(answer).trim().toUpperCase() === String(lock.answer).toUpperCase();
}

/** which tiles carry the current on a solved fuse board (for the hint) */
function fusePath({ rows, cols, startRow, endRow, tiles }) {
  const N = 1, E = 2, S = 4, W = 8;
  const DIRS = [[N, -1, 0, S], [E, 0, 1, W], [S, 1, 0, N], [W, 0, -1, E]];
  const prev = new Map();
  const q = [[startRow, 0, W, -1]];
  const seen = new Set();
  while (q.length) {
    const [r, c, need, from] = q.shift();
    if (c >= cols) {
      if (r !== endRow) continue;
      const path = [];
      for (let k = from; k !== -1; k = prev.get(k)) path.push(k);
      return path;
    }
    if (r < 0 || r >= rows || c < 0) continue;
    const k = r * cols + c;
    if (!(tiles[k] & need) || seen.has(k)) continue;
    seen.add(k);
    prev.set(k, from);
    for (const [b, dr, dc, opp] of DIRS) if (tiles[k] & b && b !== need) q.push([r + dr, c + dc, opp, k]);
  }
  return [];
}

/** one hint per puzzle: words, plus an assist the game can switch on. Never the answer outright. */
export function hintFor(lock, clue) {
  const p = lock.params;
  switch (lock.type) {
    case 'code':
      return { text: `The first two digits are ${lock.answer[0]} and ${lock.answer[1]}.` };
    case 'cipher':
      return { text: `The note begins with the word “${clue.title.split(' ')[0].toUpperCase()}”. Turn the wheel until that word appears.` };
    case 'fingerprint': {
      const wrong = [0, 1, 2, 3].filter((k) => String(k) !== lock.answer).slice(0, 2);
      return { text: `It is not print ${wrong[0] + 1}, and it is not print ${wrong[1] + 1}.`, data: { ruledOut: wrong } };
    }
    case 'morse':
      return { text: `The word has ${lock.answer.length} letters and starts with ${lock.answer[0]}.` };
    case 'desk':
      return { text: `Look closely at ${DESK_NAMES[lock.target]}.` };
    case 'shelf': {
      const b = p.books[Number(lock.answer)];
      return { text: `The book you want has a ${b.color} spine.`, data: { color: b.color } };
    }
    case 'alibi': {
      const s = Math.floor(lock.answer.length / 2);
      const room = Number(lock.answer[s]);
      return { text: `${p.suspects[s]} was in ${p.rooms[room]}. It is now inked into the grid.`, data: { fixed: { s, r: room } } };
    }
    case 'spot':
      return { text: 'The places that changed glow faintly for a moment.', assist: true };
    case 'slider':
      return { text: 'Numbers are now painted on the pieces. Put them in order, left to right, top to bottom.', assist: true };
    case 'flashlight':
      return { text: 'Your lamp burns brighter, and the glints pulse harder.', assist: true };
    case 'fuse':
      return { text: 'The tiles that must carry the current are now outlined. Turn only those.', assist: true, data: { path: fusePath(p) } };
    case 'memory':
      return { text: 'Every photograph flips over for three seconds. Remember where they are.', assist: true };
    case 'musicbox':
      return { text: 'The keys are numbered now, and the tune plays slower.', assist: true };
    case 'letter':
      return { text: `The first line reads: “${p.strips.find((x) => x.k === 0).text}”`, assist: true };
    case 'hidden':
      return { text: 'For a moment, everything on the list shimmers.', assist: true };
    default:
      return { text: 'Look again, slowly.' };
  }
}

/** the part of a lock the player may see — fingerprints are drawn here so seeds never leave the server */
export function publicLock(lock) {
  if (lock.type !== 'fingerprint') return { type: lock.type, prompt: lock.prompt, params: lock.params };
  const { seeds, jitter, rotations } = lock.params;
  return {
    type: lock.type,
    prompt: lock.prompt,
    params: {
      target: fingerprintPaths(seeds[Number(lock.answer)], jitter),
      candidates: seeds.map((sd) => fingerprintPaths(sd, sd + 1)),
      rotations,
    },
  };
}
