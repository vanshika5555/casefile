import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api.js';
import AppHeader from '../components/AppHeader.jsx';
import PuzzleModal, { PUZZLE_NAMES } from '../components/puzzles/PuzzleModal.jsx';
import { ICON } from '../components/puzzles/LockedCard.jsx';

const LEVELS = [
  { id: 'easy', label: 'Easy', tone: 'text-emerald-400' },
  { id: 'normal', label: 'Normal', tone: 'text-paper' },
  { id: 'nightmare', label: 'Nightmare', tone: 'text-blood-bright' },
];
const KEY = 'cf-training';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const save = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* private mode */
  }
};
const fmt = (s) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`);

/** every mini-game, any difficulty, no case and no score — best times live on this device */
export default function Training() {
  const [types, setTypes] = useState([]);
  const [level, setLevel] = useState('normal');
  const [game, setGame] = useState(null); // { type, level, seed, roomId, lock }
  const [best, setBest] = useState(load);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const started = useRef(0);

  useEffect(() => {
    api('/practice').then((d) => setTypes(d.types)).catch((e) => setError(e.message));
  }, []);

  const open = async (type, lv = level) => {
    setError('');
    try {
      const d = await api(`/practice/${type}?level=${lv}`);
      setResult('');
      started.current = Date.now();
      setGame(d);
    } catch (e) {
      setError(e.message);
    }
  };

  const check = async (body) => {
    if (body.skip) return false;
    const d = await api(`/practice/${game.type}/check`, { method: 'POST', body: { level: game.level, seed: game.seed, answer: String(body.answer ?? '') } });
    if (d.solved) {
      const secs = Math.max(1, Math.round((Date.now() - started.current) / 1000));
      const k = `${game.type}:${game.level}`;
      const prev = best[k];
      const next = { ...best, [k]: prev ? Math.min(prev, secs) : secs };
      setBest(next);
      save(next);
      setResult(!prev ? `${fmt(secs)}. Your first ${game.level} solve.` : secs < prev ? `${fmt(secs)}. A new best (was ${fmt(prev)}).` : `${fmt(secs)}. Your best is ${fmt(prev)}.`);
    }
    return d.solved;
  };

  const solvedCount = types.filter((t) => best[`${t}:${level}`]).length;

  return (
    <main className="relative min-h-dvh overflow-hidden pb-24">
      <AppHeader />
      <div className="mx-auto max-w-6xl px-6 pt-10 sm:px-10">
        <p className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">The training room</p>
        <h1 className="mt-3 font-display text-5xl sm:text-6xl">Sharpen your eye.</h1>
        <p className="mt-3 max-w-xl font-type text-sm text-paper-dim">
          Every lock you will meet in a case, on its own. No score, no penalty, hints are free. Your best times are kept on this device.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <div className="inline-flex rounded-sm border border-ash p-1" role="radiogroup" aria-label="Difficulty">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                role="radio"
                aria-checked={level === l.id}
                onClick={() => setLevel(l.id)}
                className={`rounded-sm px-4 py-2 font-type text-xs uppercase tracking-[0.25em] transition ${level === l.id ? `bg-ash ${l.tone}` : 'text-smoke hover:text-paper'}`}
              >
                {l.label}
              </button>
            ))}
          </div>
          {types.length > 0 && (
            <span className="font-type text-xs text-smoke">
              {solvedCount} of {types.length} solved on {level}
            </span>
          )}
        </div>

        {error && <p className="mt-6 font-type text-sm text-blood-bright">{error}</p>}

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {types.map((t) => {
            const b = best[`${t}:${level}`];
            return (
              <button
                key={t}
                onClick={() => open(t)}
                className={`group relative flex flex-col items-start rounded-sm border p-4 text-left transition hover:-translate-y-0.5 ${b ? 'border-brass/50 bg-[#14110b]' : 'border-ash bg-ink hover:border-paper-dim'}`}
              >
                <span className="text-3xl" aria-hidden="true">{ICON[t]}</span>
                <span className="mt-3 font-display text-xl leading-tight text-paper">{PUZZLE_NAMES[t]}</span>
                <span className="mt-2 font-type text-[11px] uppercase tracking-[0.2em] text-smoke">{b ? <span className="text-brass">Best {fmt(b)}</span> : 'Not yet solved'}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-12 font-type text-xs text-smoke">
          Ready for the real thing? <Link to="/cases" className="text-paper underline-offset-4 hover:underline">Open a case →</Link>
          <span className="mx-3">·</span>
          <Link to="/how-it-works" className="text-paper underline-offset-4 hover:underline">How it’s built →</Link>
        </p>
      </div>

      {game && (
        <PuzzleModal
          key={game.seed}
          clue={{ id: 'practice', roomId: game.roomId, lock: game.lock }}
          onUnlocked={() => {}}
          onClose={() => setGame(null)}
          practice={{
            label: `Training · ${game.level}`,
            check,
            hint: async () => (await api(`/practice/${game.type}/hint`, { method: 'POST', body: { level: game.level, seed: game.seed } })).hint,
            onAgain: () => open(game.type, game.level),
            result,
          }}
        />
      )}
    </main>
  );
}
