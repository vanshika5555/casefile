import { useState } from 'react';
import { click } from '../../lib/sfx.js';

const SPINE = { red: '#6e1418', green: '#1f3b26', blue: '#1d2b44', black: '#121212', brown: '#4a3016' };

export default function Bookshelf({ params, submit, busy, hint }) {
  const [wrong, setWrong] = useState([]);
  const [pulled, setPulled] = useState(null);
  const shelves = [0, 1].map((s) => params.books.map((b, i) => ({ ...b, i })).filter((b) => b.shelf === s));
  const hintColor = hint?.data?.color;

  const pull = async (i) => {
    if (busy || wrong.includes(i)) return;
    click();
    setPulled(i);
    const ok = await submit(String(i));
    if (!ok) {
      setWrong((w) => [...w, i]);
      setTimeout(() => setPulled(null), 400);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-2xl rounded-sm border-[10px] border-[#3a2714] bg-[#140d07] p-3 shadow-[inset_0_10px_30px_rgba(0,0,0,0.9)]">
        {shelves.map((row, s) => (
          <div key={s} className="relative mb-3 flex h-40 items-end gap-[3px] overflow-x-auto border-b-[10px] border-[#3a2714] px-2 last:mb-0">
            {row.map((b, k) => (
              <div key={b.i} className="contents">
                {params.candle && params.candle.shelf === s && params.candle.after === k && <Candle />}
                <button
                  onClick={() => pull(b.i)}
                  disabled={wrong.includes(b.i)}
                  aria-label={b.title}
                  title={b.title}
                  className={`relative flex shrink-0 items-center justify-center rounded-t-[3px] border-x border-black/40 transition-transform duration-300 ${pulled === b.i ? '-translate-y-6' : 'hover:-translate-y-2'} ${wrong.includes(b.i) ? 'opacity-40' : ''} ${hintColor && b.color !== hintColor ? 'opacity-30' : ''}`}
                  style={{ width: b.w, height: 100 + ((b.i * 37) % 4) * 9, background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent 30%, rgba(0,0,0,0.35)), ${SPINE[b.color]}` }}
                >
                  <span
                    className="whitespace-nowrap font-display text-[10px] tracking-wide text-[#d9c79c]"
                    style={{ writingMode: 'vertical-rl', transform: b.flip ? 'rotate(0deg)' : 'rotate(180deg)' }}
                  >
                    {b.title}
                  </span>
                  <span className="absolute inset-x-0 top-2 h-px bg-[#c9a45a]/50" />
                  <span className="absolute inset-x-0 bottom-2 h-px bg-[#c9a45a]/50" />
                </button>
              </div>
            ))}
            {params.candle && params.candle.shelf === s && params.candle.after >= row.length && <Candle />}
          </div>
        ))}
      </div>
      <p className="mt-4 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        Tap a book to pull it. {wrong.length > 0 && <span className="text-blood-bright">{wrong.length} wrong</span>}
      </p>
    </div>
  );
}

function Candle() {
  return (
    <div className="relative mx-2 flex h-24 w-5 shrink-0 flex-col items-center justify-end" aria-label="A candle">
      <span className="glow-pulse mb-1 h-4 w-2.5 rounded-full bg-amber-200 shadow-[0_0_18px_8px_rgba(255,200,90,0.55)]" />
      <span className="h-14 w-4 rounded-sm bg-[#e9e1cf]" />
      <span className="h-1.5 w-6 rounded-sm bg-[#8a6a35]" />
    </div>
  );
}
