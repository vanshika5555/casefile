import { useEffect, useMemo, useRef, useState } from 'react';
import { portraitUrl, roomUrl, ROOM_NAMES } from '../../lib/assets.js';
import { replayFrames, REPLAY_ROOMS } from '../../lib/nightReplay.js';

const COLS = 3;
const STEP_MS = 2800;

/** the truth timeline played out on a floor plan: faces move room to room, minute by minute */
export default function NightReplay({ timeline, suspects, victim, killerId }) {
  const people = useMemo(() => [...suspects.map((s) => ({ id: s.id, name: s.name, portraitId: s.portraitId })), { id: 'victim', name: victim.name, portraitId: victim.portraitId }], [suspects, victim]);
  const frames = useMemo(() => replayFrames(timeline, people, 'victim'), [timeline, people]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const listRef = useRef(null);
  const f = frames[step];

  useEffect(() => {
    if (!playing) return;
    if (step >= frames.length - 1) return setPlaying(false);
    const t = setTimeout(() => setStep((s) => s + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [playing, step, frames.length]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-step="${step}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [step]);

  // seat people inside their room; anyone not yet placed waits on the landing below
  const seats = {};
  const byRoom = {};
  for (const p of people) (byRoom[f.where[p.id] || 'away'] ||= []).push(p.id);
  for (const [room, ids] of Object.entries(byRoom)) {
    const i = REPLAY_ROOMS.indexOf(room);
    ids.forEach((id, k) => {
      if (i < 0) seats[id] = { left: k * 11, top: 109 };
      else {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const per = Math.min(ids.length, 3);
        seats[id] = { left: (col + 0.5) * (100 / COLS) - (per * 9) / 2 + (k % 3) * 9 + 1, top: row * 50 + 22 + Math.floor(k / 3) * 15 };
      }
    });
  }

  const go = (s) => {
    setPlaying(false);
    setStep(Math.max(0, Math.min(frames.length - 1, s)));
  };

  return (
    <div
      className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(step + 1);
        if (e.key === 'ArrowLeft') go(step - 1);
      }}
    >
      <div>
        <div className="relative w-full" style={{ paddingBottom: '84%' }}>
          <div className="absolute inset-x-0 top-0 grid h-[78%] grid-cols-3 grid-rows-2 gap-1 rounded-sm border-4 border-[#2a2219] bg-[#2a2219]">
            {REPLAY_ROOMS.map((r) => {
              const lit = f.rooms.includes(r);
              const murder = f.dead && r === f.where.victim;
              return (
                <div key={r} className="relative overflow-hidden bg-ink">
                  <img src={roomUrl(r)} alt="" className={`absolute inset-0 h-full w-full object-cover transition duration-700 ${lit ? 'opacity-60' : 'opacity-15'} ${murder ? 'sepia' : ''}`} />
                  {murder && <div className="absolute inset-0 bg-blood/30 mix-blend-multiply" />}
                  <span className={`absolute left-2 top-1.5 font-type text-[10px] uppercase tracking-[0.25em] ${lit ? 'text-paper' : 'text-smoke'}`}>{ROOM_NAMES[r].replace('The ', '')}</span>
                </div>
              );
            })}
          </div>
          <span className="absolute left-0 top-[80.5%] font-type text-[10px] uppercase tracking-[0.25em] text-smoke">Unaccounted for</span>
          {people.map((p) => {
            const s = seats[p.id];
            const dead = p.id === 'victim' && f.dead;
            const moved = f.moved.includes(p.id);
            return (
              <div
                key={p.id}
                className="absolute w-[8%] transition-all duration-1000 ease-in-out"
                style={{ left: `${s.left}%`, top: `${s.top * 0.78}%` }}
                title={p.name}
              >
                <div className={`relative aspect-square overflow-hidden rounded-full border-2 bg-soot ${p.id === killerId ? 'border-blood-bright' : p.id === 'victim' ? 'border-paper' : 'border-paper-dim/60'} ${moved ? 'shadow-[0_0_18px_6px_rgba(201,164,90,0.75)]' : ''}`}>
                  {p.portraitId && <img src={portraitUrl(p.portraitId)} alt={p.name} className={`h-full w-full object-cover ${dead ? 'grayscale' : ''}`} />}
                  {dead && <span className="absolute inset-0 flex items-center justify-center bg-ink/50 text-lg text-blood-bright">✕</span>}
                </div>
                <div className="mt-0.5 truncate text-center font-type text-[9px] text-paper-dim">{p.name.split(' ').find((w) => !/\./.test(w)) || p.name}</div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-center gap-3">
          <button onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous" className="h-9 w-9 rounded-full border border-ash text-paper disabled:opacity-30">‹</button>
          <button
            onClick={() => {
              if (step >= frames.length - 1) setStep(0);
              setPlaying((p) => !p);
            }}
            className="rounded-sm border border-blood-bright bg-blood/30 px-5 py-2 font-type text-xs uppercase tracking-[0.3em] text-paper hover:bg-blood/50"
          >
            {playing ? 'Pause' : step >= frames.length - 1 ? 'Replay' : step === 0 ? 'Play the night' : 'Play'}
          </button>
          <button onClick={() => go(step + 1)} disabled={step === frames.length - 1} aria-label="Next" className="h-9 w-9 rounded-full border border-ash text-paper disabled:opacity-30">›</button>
          <input type="range" min={0} max={frames.length - 1} value={step} onChange={(e) => go(Number(e.target.value))} aria-label="Time" className="flex-1 accent-[#e5484d]" />
          <span className="w-12 text-right font-type text-sm text-blood-bright">{f.time}</span>
        </div>
        <p className="mt-2 font-type text-[11px] text-smoke">
          <span className="text-blood-bright">Red ring</span>: the killer. <span className="text-brass">Gold glow</span>: just moved. Positions are read from the truth file, so treat them as the detective’s best reconstruction.
        </p>
      </div>

      <ol ref={listRef} className="max-h-[30rem] overflow-y-auto border-l border-ash">
        {frames.map((fr, i) => (
          <li key={i} data-step={i}>
            <button onClick={() => go(i)} className={`relative w-full pb-4 pl-6 pr-2 text-left transition ${i === step ? 'opacity-100' : i < step ? 'opacity-60' : 'opacity-35 hover:opacity-70'}`}>
              <span className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ${i <= step ? 'bg-blood-bright' : 'bg-ash'}`} />
              <div className="font-type text-xs text-blood-bright">{fr.time}</div>
              <p className={`font-type text-sm ${i === step ? 'text-paper' : 'text-paper-dim'}`}>{fr.event}</p>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
