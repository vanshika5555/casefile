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

const shuffle = (arr, r) => {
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

export const PUZZLE_TYPES = ['code', 'cipher', 'slider', 'fingerprint', 'flashlight'];
export const CLIENT_SOLVED = new Set(['slider', 'flashlight']); // skill puzzles, verified client-side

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
export function generateLocks(caseId, file) {
  const r = rng(String(caseId));
  const clues = [...file.clues].sort((a, b) => a.id.localeCompare(b.id));
  const lockCount = Math.min(5, Math.max(2, Math.round(clues.length / 2)));
  const chosen = shuffle(clues, r).slice(0, lockCount);
  const types = shuffle(PUZZLE_TYPES, r);
  const codes = codeSources(file);
  const locks = {};

  chosen.forEach((clue, i) => {
    let type = types[i % types.length];
    if (type === 'code' && !codes.length) type = 'cipher';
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
    } else if (type === 'slider') {
      locks[clue.id] = { type, prompt: 'A photograph torn into pieces. Put it back together.', params: { roomId: clue.roomId, seed }, answer: 'solved' };
    } else {
      const spots = Array.from({ length: 3 }, () => ({ x: 0.1 + r() * 0.8, y: 0.15 + r() * 0.7 }));
      locks[clue.id] = { type: 'flashlight', prompt: 'Something glints in the dark. Find all three.', params: { roomId: clue.roomId, spots }, answer: 'solved' };
    }
  });
  return locks;
}

/** check an answer. Returns true/false. */
export function checkAnswer(lock, answer) {
  if (CLIENT_SOLVED.has(lock.type)) return answer === 'solved';
  return String(answer).trim() === lock.answer;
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
