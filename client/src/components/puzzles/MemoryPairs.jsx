import { useEffect, useMemo, useRef, useState } from 'react';
import { portraitUrl } from '../../lib/assets.js';
import { chime, click, tone } from '../../lib/sfx.js';

function seeded(seed) {
  let a = seed >>> 0;
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export default function MemoryPairs({ params, submit, busy, hint }) {
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    if (!hint?.assist) return;
    setPeek(true);
    const t = setTimeout(() => setPeek(false), 3000);
    return () => clearTimeout(t);
  }, [hint?.assist]);
  const deck = useMemo(() => {
    const r = seeded(params.seed);
    const d = [...params.faces, ...params.faces].map((face, i) => ({ face, i }));
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }, [params]);
  const [open, setOpen] = useState([]);
  const [matched, setMatched] = useState(new Set());
  const [misses, setMisses] = useState(0);
  const lock = useRef(false);
  const done = matched.size === params.faces.length;

  useEffect(() => {
    if (!done) return;
    chime();
    const t = setTimeout(() => submit('solved'), 800);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const flip = (k) => {
    if (peek || lock.current || busy || open.includes(k) || matched.has(deck[k].face)) return;
    click();
    const next = [...open, k];
    setOpen(next);
    if (next.length < 2) return;
    const [a, b] = next.map((x) => deck[x].face);
    if (a === b) {
      tone(880, 220, { type: 'triangle', vol: 0.08 });
      setMatched((m) => new Set(m).add(a));
      setOpen([]);
    } else {
      lock.current = true;
      setMisses((m) => m + 1);
      setTimeout(() => {
        tone(160, 200, { type: 'sawtooth', vol: 0.05 });
        setOpen([]);
        lock.current = false;
      }, 850);
    }
  };

  const cols = deck.length === 10 ? 'grid-cols-4 sm:grid-cols-5' : 'grid-cols-4';
  return (
    <div className="flex flex-col items-center">
      <div className={`grid ${cols} gap-3`}>
        {deck.map((card, k) => {
          const up = peek || open.includes(k) || matched.has(card.face);
          return (
            <button key={k} onClick={() => flip(k)} aria-label={up ? 'Photograph' : 'Face-down photograph'} className="group h-28 w-[88px] [perspective:600px] sm:h-36 sm:w-28">
              <div className={`relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d] ${up ? '[transform:rotateY(180deg)]' : ''}`}>
                <div className="absolute inset-0 flex items-center justify-center rounded-sm border border-[#4a3c26] bg-[repeating-linear-gradient(45deg,#1d1810_0_8px,#241d13_8px_16px)] [backface-visibility:hidden] group-hover:border-brass">
                  <span className="font-display text-3xl text-brass/50">?</span>
                </div>
                <div className={`absolute inset-0 overflow-hidden rounded-sm border-4 border-[#e9e1cf] bg-ink [backface-visibility:hidden] [transform:rotateY(180deg)] ${matched.has(card.face) ? 'opacity-70' : ''}`}>
                  <img src={portraitUrl(card.face)} alt="" className="h-full w-full object-cover grayscale" draggable="false" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-5 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        {matched.size} / {params.faces.length} pairs · {misses} wrong
      </div>
    </div>
  );
}
