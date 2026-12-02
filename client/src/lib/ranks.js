export const RANKS = [
  { min: 0, name: 'Rookie' },
  { min: 3, name: 'Gumshoe' },
  { min: 10, name: 'Inspector' },
  { min: 25, name: 'Detective' },
  { min: 50, name: 'Chief Inspector' },
  { min: 100, name: 'Legend' },
];

export function rankProgress(solved = 0) {
  let i = RANKS.length - 1;
  while (i > 0 && solved < RANKS[i].min) i--;
  const current = RANKS[i];
  const next = RANKS[i + 1] || null;
  const pct = next ? Math.round(((solved - current.min) / (next.min - current.min)) * 100) : 100;
  return { current, next, pct, toGo: next ? next.min - solved : 0 };
}

export const AVATAR_VARIANTS = ['plain', 'hat', 'bun', 'glasses'];
export const AVATAR_TINTS = {
  ash: '#1c1a18',
  blood: '#2e0b0e',
  bile: '#1a2016',
  brass: '#2b2213',
  night: '#0f1520',
};
