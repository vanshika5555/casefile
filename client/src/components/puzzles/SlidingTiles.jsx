import { useEffect, useMemo, useState } from 'react';
import { roomUrl } from '../../lib/assets.js';


function seeded(seed) {
  let a = seed >>> 0;
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** shuffle by random legal moves from the solved state, so it is always solvable */
function scramble(seed, N) {
  const SOLVED = [...Array(N * N).keys()];
  const r = seeded(seed);
  const t = [...SOLVED];
  let blank = N * N - 1;
  let prev = -1;
  for (let m = 0; m < 40 * N * N; m++) {
    const opts = [blank - N, blank + N, blank % N ? blank - 1 : -1, blank % N < N - 1 ? blank + 1 : -1].filter((i) => i >= 0 && i < N * N && i !== prev);
    const pick = opts[Math.floor(r() * opts.length)];
    [t[blank], t[pick]] = [t[pick], t[blank]];
    prev = blank;
    blank = pick;
  }
  return t.join() === SOLVED.join() ? scramble(seed + 1, N) : t;
}

export default function SlidingTiles({ params, submit, busy, hint }) {
  const N = params.size || 3;
  const SOLVED = useMemo(() => [...Array(N * N).keys()], [N]);
  const start = useMemo(() => scramble(params.seed, N), [params.seed, N]);
  const [tiles, setTiles] = useState(start);
  const [moves, setMoves] = useState(0);
  const [peek, setPeek] = useState(false);
  const done = tiles.join() === SOLVED.join();

  useEffect(() => {
    if (done) submit('solved');
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = (pos) => {
    if (done || busy) return;
    const blank = tiles.indexOf(N * N - 1);
    const adj = (Math.abs(pos - blank) === 1 && Math.floor(pos / N) === Math.floor(blank / N)) || Math.abs(pos - blank) === N;
    if (!adj) return;
    const t = [...tiles];
    [t[pos], t[blank]] = [t[blank], t[pos]];
    setTiles(t);
    setMoves((m) => m + 1);
  };

  const img = roomUrl(params.roomId);
  return (
    <div className="flex flex-col items-center">
      <div className="relative aspect-[16/9] w-full max-w-xl overflow-hidden rounded-sm border-4 border-[#e9e1cf] bg-ink shadow-2xl">
        {peek ? (
          <img src={img} alt="" className="h-full w-full object-cover opacity-80" />
        ) : (
          <div className="grid h-full w-full gap-[2px] bg-ink" style={{ gridTemplateColumns: `repeat(${N}, 1fr)`, gridTemplateRows: `repeat(${N}, 1fr)` }}>
            {tiles.map((tile, pos) =>
              tile === N * N - 1 && !done ? (
                <div key={pos} className="bg-ink" />
              ) : (
                <button
                  key={pos}
                  onClick={() => move(pos)}
                  aria-label={`Tile ${tile + 1}`}
                  className="relative h-full w-full transition-transform active:scale-95"
                  style={{
                    backgroundImage: `url(${img})`,
                    backgroundSize: `${N * 100}% ${N * 100}%`,
                    backgroundPosition: `${((tile % N) / (N - 1)) * 100}% ${(Math.floor(tile / N) / (N - 1)) * 100}%`,
                  }}
                >
                  {hint?.assist && !done && <span className="absolute left-1 top-0.5 rounded-sm bg-ink/75 px-1 font-type text-xs text-paper">{tile + 1}</span>}
                </button>
              )
            )}
          </div>
        )}
      </div>
      <div className="mt-4 flex items-center gap-6 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        <span>{moves} moves</span>
        <button onMouseDown={() => setPeek(true)} onMouseUp={() => setPeek(false)} onMouseLeave={() => setPeek(false)} onTouchStart={() => setPeek(true)} onTouchEnd={() => setPeek(false)} className="text-paper-dim hover:text-paper">
          Hold to peek
        </button>
        <button onClick={() => { setTiles(start); setMoves(0); }} className="text-paper-dim hover:text-paper">Reset</button>
      </div>
      <p className="mt-2 font-type text-xs text-smoke">Tap a piece next to the gap to slide it.</p>
    </div>
  );
}
