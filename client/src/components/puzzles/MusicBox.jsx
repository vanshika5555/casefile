import { useEffect, useRef, useState } from 'react';
import { buzz, chime, tone, wait } from '../../lib/sfx.js';

const NOTES = [
  { f: 392, c: '#7d0a10' },
  { f: 440, c: '#6b5326' },
  { f: 523, c: '#3b4a5a' },
  { f: 587, c: '#3f5a3b' },
  { f: 659, c: '#5a3b5a' },
];

export default function MusicBox({ params, submit, busy, hint }) {
  const seq = params.seq;
  const FIRST = Math.min(3, seq.length);
  const slow = hint?.assist ? 1.7 : 1;
  const [round, setRound] = useState(FIRST);
  const [pos, setPos] = useState(0);
  const [active, setActive] = useState(-1);
  const [phase, setPhase] = useState('idle'); // idle | playing | yours | done
  const [msg, setMsg] = useState('');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const playRound = async (n) => {
    setPhase('playing');
    setPos(0);
    await wait(500);
    for (let i = 0; i < n; i++) {
      if (!alive.current) return;
      setActive(seq[i]);
      tone(NOTES[seq[i]].f, 420, { type: 'triangle', vol: 0.14 });
      await wait(450 * slow);
      setActive(-1);
      await wait(160 * slow);
    }
    if (alive.current) setPhase('yours');
  };

  const press = async (k) => {
    if (phase !== 'yours' || busy) return;
    setActive(k);
    tone(NOTES[k].f, 320, { type: 'triangle', vol: 0.14 });
    setTimeout(() => setActive(-1), 180);
    if (k !== seq[pos]) {
      buzz();
      setMsg('The tune breaks. Listen again.');
      return playRound(round);
    }
    if (pos + 1 < round) return setPos(pos + 1);
    if (round === seq.length) {
      setPhase('done');
      setMsg('');
      chime();
      await wait(700);
      return submit('solved');
    }
    setMsg('');
    setRound(round + 1);
    playRound(round + 1);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="rounded-lg border-4 border-[#4a3c26] bg-gradient-to-b from-[#2b2116] to-[#130f09] p-6 shadow-[inset_0_6px_30px_rgba(0,0,0,0.9),0_20px_40px_rgba(0,0,0,0.6)]">
        <div className="flex gap-3">
          {NOTES.map((n, k) => (
            <button
              key={k}
              onClick={() => press(k)}
              aria-label={`Note ${k + 1}`}
              className="h-36 w-12 rounded-b-md border border-black/50 transition-all duration-100 sm:h-44 sm:w-14"
              style={{
                background: active === k ? '#f0d99a' : `linear-gradient(180deg, ${n.c}, #0d0a07)`,
                boxShadow: active === k ? '0 0 30px rgba(240,217,154,0.7)' : 'inset 0 -6px 12px rgba(0,0,0,0.6)',
                transform: active === k ? 'translateY(4px)' : 'none',
              }}
            >
              {hint?.assist && <span className="block pt-24 font-type text-sm text-paper/80 sm:pt-32">{k + 1}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2" aria-label={`Bar ${round - FIRST + 1} of ${seq.length - FIRST + 1}`}>
        {Array.from({ length: seq.length - FIRST + 1 }, (_, i) => (
          <span key={i} className={`h-2 w-8 rounded-full ${i < round - FIRST || phase === 'done' ? 'bg-brass' : i === round - FIRST ? 'bg-brass/40' : 'bg-ash'}`} />
        ))}
      </div>
      <div className="mt-4 h-5 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        {msg ? <span className="text-blood-bright">{msg}</span> : phase === 'playing' ? 'Listen…' : phase === 'yours' ? `Your turn · note ${pos + 1} of ${round}` : phase === 'done' ? <span className="text-amber-300">Click. The false bottom drops.</span> : ''}
      </div>
      {phase === 'idle' && (
        <button onClick={() => playRound(round)} className="mt-3 rounded-sm border border-brass px-6 py-2.5 font-type text-xs uppercase tracking-[0.3em] text-brass hover:bg-brass hover:text-ink">Wind the music box</button>
      )}
    </div>
  );
}
