import { useEffect, useMemo, useState } from 'react';
import { buzz, chime, click } from '../../lib/sfx.js';

const N = 1, E = 2, S = 4, W = 8;
const DIRS = [
  [N, -1, 0, S],
  [E, 0, 1, W],
  [S, 1, 0, N],
  [W, 0, -1, E],
];
const rotate = (m, k) => ((m << k) | (m >> (4 - k))) & 15;

/** which tiles carry current from the left terminal, and whether it reaches the right one */
function trace({ rows, cols, startRow, endRow }, masks) {
  const live = new Set();
  let done = false;
  const q = [[startRow, 0, W]];
  while (q.length) {
    const [r, c, need] = q.shift();
    if (c >= cols) {
      if (r === endRow) done = true;
      continue;
    }
    if (r < 0 || r >= rows || c < 0) continue;
    const k = r * cols + c;
    if (!(masks[k] & need) || live.has(k)) continue;
    live.add(k);
    for (const [bit, dr, dc, opp] of DIRS) if (masks[k] & bit && bit !== need) q.push([r + dr, c + dc, opp]);
  }
  return { live, done };
}

function Tile({ mask, live }) {
  const stroke = live ? '#ffb347' : '#5a4a32';
  const ends = { [N]: [50, 0], [E]: [100, 50], [S]: [50, 100], [W]: [0, 50] };
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {[N, E, S, W].filter((b) => mask & b).map((b) => (
        <line key={b} x1="50" y1="50" x2={ends[b][0]} y2={ends[b][1]} stroke={stroke} strokeWidth="16" strokeLinecap="round" style={live ? { filter: 'drop-shadow(0 0 6px #ff9a1f)' } : undefined} />
      ))}
      <circle cx="50" cy="50" r="12" fill={live ? '#ffd27a' : '#3a2f20'} />
    </svg>
  );
}

export default function FuseBox({ params, submit, busy, hint }) {
  const path = new Set(hint?.data?.path || []);
  const { rows, cols, startRow, endRow, tiles } = params;
  const [rot, setRot] = useState(params.rot);
  const masks = useMemo(() => tiles.map((t, i) => rotate(t, rot[i])), [tiles, rot]);
  const { live, done } = useMemo(() => trace(params, masks), [params, masks]);
  const [turns, setTurns] = useState(0);

  useEffect(() => {
    if (!done) return;
    chime();
    const t = setTimeout(() => submit('solved'), 700);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const turn = (i) => {
    if (done || busy) return;
    click();
    setRot((r) => r.map((v, k) => (k === i ? (v + 1) % 4 : v)));
    setTurns((n) => n + 1);
  };

  const Terminal = ({ row, side, on }) => (
    <div className="absolute flex items-center" style={{ top: `${((row + 0.5) / rows) * 100}%`, [side]: '-34px', transform: 'translateY(-50%)' }}>
      <span className={`block h-6 w-6 rounded-full border-2 ${on ? 'border-amber-300 bg-amber-400 shadow-[0_0_18px_#ffb347]' : 'border-[#6b5326] bg-[#2a2216]'}`} />
    </div>
  );

  return (
    <div className="flex flex-col items-center">
      <div className="relative rounded-md border-4 border-[#4a3c26] bg-[#16120c] p-3 shadow-[inset_0_6px_30px_rgba(0,0,0,0.9),0_20px_40px_rgba(0,0,0,0.6)]">
        <Terminal row={startRow} side="left" on />
        <Terminal row={endRow} side="right" on={done} />
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {masks.map((m, i) => (
            <button
              key={i}
              onClick={() => turn(i)}
              aria-label={`Tile ${i + 1}`}
              // tiles shrink to fit a phone: the box, its padding and both terminals take ~8.5rem
              style={{ width: `min(72px, calc((100vw - 8.5rem) / ${cols}))`, height: `min(72px, calc((100vw - 8.5rem) / ${cols}))` }}
              className={`rounded-sm border bg-[#1f1910] transition hover:bg-[#2a2216] ${live.has(i) ? 'border-amber-700/70' : path.has(i) ? 'border-amber-300/80 shadow-[inset_0_0_12px_rgba(255,200,90,0.35)]' : 'border-[#33291b]'}`}
            >
              <Tile mask={m} live={live.has(i)} />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        {done ? <span className="text-amber-300">The lights come on.</span> : <>{turns} turns · tap a tile to rotate it</>}
      </div>
      <button onClick={() => { buzz(); setRot(params.rot); setTurns(0); }} className="mt-2 font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim hover:text-paper">Reset</button>
    </div>
  );
}
