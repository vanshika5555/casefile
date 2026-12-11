/**
 * "How and why": after naming the killer, the detective picks the weapon and the real motive
 * from shuffled options. Options are rebuilt from the case id every time, so nothing is stored
 * and the answer never travels to the client before the accusation.
 */
import { rng, shuffle } from './locks.js';

const DECOY_WEAPONS = [
  'A fireplace poker', 'Poison in the brandy', 'A silk scarf', 'A letter opener', 'A revolver', 'A heavy candlestick',
  'A pillow', 'Sleeping draught', 'A garden spade', 'A length of rope', 'A cut brake line', 'A push down the stairs',
];

const tidy = (s) => { const t = String(s).trim().replace(/\.$/, ''); return t.charAt(0).toUpperCase() + t.slice(1); };
const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');

export function deductionOptions(caseKey, file) {
  const r = rng(`deduce-${caseKey}`);
  const truthWeapon = file.truth.weapon;
  const decoyW = shuffle(DECOY_WEAPONS.filter((w) => !norm(truthWeapon).includes(norm(w)) && !norm(w).includes(norm(truthWeapon))), r).slice(0, 3);
  const weapons = shuffle([truthWeapon, ...decoyW], r);

  const killer = file.suspects.find((s) => s.id === file.truth.killerId);
  const otherMotives = file.suspects.filter((s) => s.id !== killer?.id).map((s) => s.motive);
  const motives = shuffle([file.truth.motive, ...shuffle(otherMotives, r).slice(0, 3)], r);

  return {
    // same capitalisation and no trailing full stop on every option, so the true one doesn't stand out
    weapons: weapons.map((text, i) => ({ id: `w${i}`, text: tidy(text) })),
    motives: motives.map((text, i) => ({ id: `m${i}`, text: tidy(text) })),
    answer: { weapon: `w${weapons.indexOf(truthWeapon)}`, motive: `m${motives.indexOf(file.truth.motive)}` },
  };
}
