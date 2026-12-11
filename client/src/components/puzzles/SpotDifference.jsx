import { useEffect, useRef, useState } from 'react';
import { roomUrl } from '../../lib/assets.js';
import { buzz, chime, click } from '../../lib/sfx.js';
import { ICONS } from './HiddenObjects.jsx';

/** how an item looks in each copy: the right copy carries the tampering */
function look(it, diff, side) {
  const base = { icon: it.id, rot: it.rot, color: '#d9c79c', show: true };
  if (!diff || side === 'left') return diff?.kind === 'extra' ? { ...base, show: false } : base;
  if (diff.kind === 'gone') return { ...base, show: false };
  if (diff.kind === 'swap') return { ...base, icon: diff.to };
  if (diff.kind === 'red') return { ...base, color: '#c4141f' };
  if (diff.kind === 'turn') return { ...base, rot: it.rot + 90 };
  return base; // 'extra': only the right copy shows it
}

function Copy({ params, side, found, onHit, onMiss, glow }) {
  const ref = useRef(null);
  const byIndex = Object.fromEntries(params.diffs.map((d) => [d.i, d]));
  const tap = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const hit = params.items.find((it) => byIndex[it.k] && !found.includes(it.k) && Math.hypot((it.x - x) * 1.78, it.y - y) < 0.075);
    if (hit) onHit(hit.k);
    else onMiss();
  };
  return (
    <div ref={ref} onClick={tap} className="relative aspect-[16/9] w-full cursor-crosshair overflow-hidden rounded-sm border-4 border-[#e9e1cf] bg-ink select-none">
      <img src={roomUrl(params.roomId)} alt="" draggable="false" className="h-full w-full object-cover brightness-[0.85] sepia-[0.2]" />
      {params.items.map((it) => {
        const v = look(it, byIndex[it.k], side);
        const got = found.includes(it.k);
        return (
          <div key={it.k} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${it.x * 100}%`, top: `${it.y * 100}%`, width: `${it.s * 100}%` }}>
            {v.show && (
              <svg viewBox="0 0 24 24" fill="none" stroke={v.color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="block w-full" style={{ transform: `rotate(${v.rot}deg)`, opacity: params.alpha, filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.8))' }}>
                {ICONS[v.icon]}
              </svg>
            )}
            {!v.show && <div className="aspect-square w-full" />}
            {got && <span className="absolute -inset-2 rounded-full border-2 border-blood-bright" />}
            {glow && byIndex[it.k] && !got && <span className="absolute -inset-3 animate-pulse rounded-full bg-amber-300/25" />}
          </div>
        );
      })}
    </div>
  );
}

export default function SpotDifference({ params, submit, hint }) {
  const [found, setFound] = useState([]);
  const [misses, setMisses] = useState(0);
  const [glow, setGlow] = useState(false);
  const total = params.diffs.length;
  const done = found.length === total;

  useEffect(() => {
    if (!done) return;
    chime();
    const t = setTimeout(() => submit('solved'), 800);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hint?.assist) return;
    setGlow(true);
    const t = setTimeout(() => setGlow(false), 2500);
    return () => clearTimeout(t);
  }, [hint?.assist]);

  const hit = (k) => {
    if (done) return;
    click();
    setFound((f) => (f.includes(k) ? f : [...f, k]));
  };
  const miss = () => {
    if (done) return;
    buzz();
    setMisses((m) => m + 1);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 font-type text-[10px] uppercase tracking-[0.3em] text-smoke">9:40 pm</div>
          <Copy params={params} side="left" found={found} onHit={hit} onMiss={miss} glow={glow} />
        </div>
        <div>
          <div className="mb-1 font-type text-[10px] uppercase tracking-[0.3em] text-smoke">10:40 pm</div>
          <Copy params={params} side="right" found={found} onHit={hit} onMiss={miss} glow={glow} />
        </div>
      </div>
      <div className="mt-4 flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-3 w-3 rounded-full border ${i < found.length ? 'border-blood-bright bg-blood-bright' : 'border-smoke'}`} />
        ))}
      </div>
      <p className="mt-2 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        {found.length} / {total} differences · {misses} wrong taps · tap either photograph
      </p>
    </div>
  );
}
