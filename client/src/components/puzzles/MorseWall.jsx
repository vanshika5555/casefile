import { useEffect, useRef, useState } from 'react';
import { tone, wait } from '../../lib/sfx.js';

const UNIT = 170;

export default function MorseWall({ params, submit, busy }) {
  const [lit, setLit] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  const [notes, setNotes] = useState(false);
  const [guess, setGuess] = useState('');
  const [shake, setShake] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const play = async () => {
    if (playing) return;
    setPlaying(true);
    for (const letter of params.code) {
      for (const sym of letter) {
        if (!alive.current) return;
        const ms = sym === '.' ? UNIT : UNIT * 3;
        setLit(true);
        tone(520, ms, { type: 'square', vol: 0.06 });
        await wait(ms);
        setLit(false);
        await wait(UNIT);
      }
      await wait(UNIT * 3);
    }
    if (!alive.current) return;
    setPlaying(false);
    setHeard(true);
  };

  const send = async (e) => {
    e.preventDefault();
    const ok = await submit(guess);
    if (!ok) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-44 w-full max-w-md items-center justify-center overflow-hidden rounded-sm border border-ash bg-[radial-gradient(ellipse_at_center,#1c1712,#0a0908)]">
        <div className={`h-20 w-20 rounded-full transition-all duration-75 ${lit ? 'bg-amber-200 shadow-[0_0_80px_30px_rgba(255,190,90,0.55)]' : 'bg-[#2a2216] shadow-none'}`} />
        <span className="absolute bottom-3 font-type text-[10px] uppercase tracking-[0.35em] text-smoke">a crack of light through the plaster</span>
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-5 font-type text-xs uppercase tracking-[0.25em]">
        <button onClick={play} disabled={playing} className="rounded-sm border border-brass px-5 py-2.5 text-brass hover:bg-brass hover:text-ink disabled:opacity-40">
          {playing ? 'Listening…' : heard ? 'Listen again' : 'Press your ear to the wall'}
        </button>
        {heard && (
          <button onClick={() => setNotes((n) => !n)} className="text-paper-dim hover:text-paper">{notes ? 'Hide' : 'Show'} my notes</button>
        )}
      </div>
      {notes && <div className="mt-4 font-type text-2xl tracking-[0.3em] text-paper">{params.code.map((l) => l.replace(/\./g, '•').replace(/-/g, '—')).join('   ')}</div>}

      <form onSubmit={send} className="mt-6 flex gap-3" style={shake ? { animation: 'jitter 0.45s steps(2) 1' } : undefined}>
        <input
          value={guess}
          onChange={(e) => setGuess(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10))}
          placeholder="WHAT IT SPELLS"
          aria-label="Decoded word"
          className="w-52 rounded-sm border border-ash bg-ink px-4 py-3 text-center font-type text-lg tracking-[0.35em] text-paper outline-none focus:border-blood-bright"
        />
        <button disabled={busy || !guess} className="rounded-sm border border-blood-bright bg-blood px-5 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood-bright disabled:opacity-50">Answer</button>
      </form>

      <details className="mt-6 w-full max-w-md">
        <summary className="cursor-pointer text-center font-type text-[11px] uppercase tracking-[0.25em] text-smoke hover:text-paper">Torn page: the code chart</summary>
        <div className="mt-3 grid grid-cols-4 gap-x-4 gap-y-1 rounded-sm bg-[#d9ccb2] p-4 font-type text-xs text-ink sm:grid-cols-6">
          {Object.entries(params.chart).map(([k, v]) => (
            <span key={k}><strong>{k}</strong> {v.replace(/\./g, '•').replace(/-/g, '—')}</span>
          ))}
        </div>
      </details>
    </div>
  );
}
