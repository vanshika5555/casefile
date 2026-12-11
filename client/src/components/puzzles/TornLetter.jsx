import { useEffect, useState } from 'react';
import { chime, click } from '../../lib/sfx.js';

export default function TornLetter({ params, submit, busy, hint }) {
  const [strips, setStrips] = useState(params.strips);
  const [sel, setSel] = useState(null);
  const done = strips.every((s, i) => s.k === i);

  useEffect(() => {
    if (!done) return;
    chime();
    const t = setTimeout(() => submit('solved'), 900);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i) => {
    if (done || busy) return;
    click();
    if (sel === null) return setSel(i);
    if (sel !== i) setStrips((s) => {
      const n = [...s];
      [n[sel], n[i]] = [n[i], n[sel]];
      return n;
    });
    setSel(null);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-md space-y-1.5">
        {strips.map((s, i) => (
          <button
            key={s.k}
            onClick={() => pick(i)}
            className={`block w-full bg-[#d9ccb2] px-6 py-3 text-left font-display text-xl italic text-ink shadow-lg transition-all duration-200 ${sel === i ? 'translate-x-3 ring-2 ring-blood-bright' : 'hover:translate-x-1'} ${done ? 'ring-0' : ''} ${hint?.assist && s.k === 0 && !done ? 'shadow-[0_0_24px_rgba(255,200,90,0.6)]' : ''}`}
            style={{
              transform: done ? 'none' : `rotate(${((s.k * 37) % 5) - 2}deg)`,
              clipPath: 'polygon(0 6%, 4% 0, 12% 8%, 22% 1%, 35% 7%, 48% 0, 61% 6%, 75% 1%, 88% 7%, 100% 2%, 100% 94%, 92% 100%, 80% 93%, 66% 99%, 52% 92%, 38% 100%, 25% 93%, 12% 99%, 3% 93%, 0 100%)',
            }}
          >
            {s.text}
          </button>
        ))}
      </div>
      <p className="mt-5 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        {done ? <span className="text-amber-300">It reads true.</span> : sel === null ? 'Tap a strip, then tap where it belongs' : 'Now tap the strip to swap with'}
      </p>
    </div>
  );
}
