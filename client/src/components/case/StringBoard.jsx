import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Portrait from './Portrait.jsx';
import { click, tone } from '../../lib/sfx.js';

const CARD_W = 176;
const TOP = 196; // cards start below the suspects row

/** a cork board: drag the clues around, then tie red string from a clue to a suspect */
export default function StringBoard({ c, clues, closed, onLinks }) {
  const board = useRef(null);
  const suspectRefs = useRef({});
  const key = `cf-board-${c.id}`;
  const [width, setWidth] = useState(900);
  const [pos, setPos] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || '{}');
    } catch {
      return {};
    }
  });
  const [anchors, setAnchors] = useState({});
  const [holding, setHolding] = useState(null);
  const [cursor, setCursor] = useState(null);
  const drag = useRef(null);
  const [order, setOrder] = useState([]); // last touched card on top
  const links = c.links || [];

  // default layout: a loose grid, slightly crooked
  const placeOf = useCallback(
    (cl, i) => {
      if (pos[cl.id]) return pos[cl.id];
      const cols = Math.max(1, Math.floor((width - 24) / (CARD_W + 24)));
      const col = i % cols;
      const row = Math.floor(i / cols);
      const gap = (width - cols * CARD_W) / (cols + 1);
      return { x: gap + col * (CARD_W + gap), y: TOP + row * 170 + ((i * 37) % 3) * 10 };
    },
    [pos, width]
  );

  const measure = useCallback(() => {
    if (!board.current) return;
    const b = board.current.getBoundingClientRect();
    setWidth(b.width);
    const a = {};
    for (const [id, el] of Object.entries(suspectRefs.current)) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      a[id] = { x: r.left - b.left + r.width / 2, y: r.bottom - b.top - 4 };
    }
    setAnchors(a);
  }, []);
  useLayoutEffect(measure, [measure, c.suspects.length]);
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (board.current) ro.observe(board.current);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setHolding(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const savePos = (next) => {
    setPos(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* private mode */
    }
  };

  const local = (e) => {
    const b = board.current.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };

  const toggleLink = (clue, suspect) => {
    const has = links.some((l) => l.clue === clue && l.suspect === suspect);
    const next = has ? links.filter((l) => !(l.clue === clue && l.suspect === suspect)) : [...links, { clue, suspect }];
    tone(has ? 300 : 520, 120, { type: 'triangle', vol: 0.06 });
    onLinks(next);
  };

  const cards = clues.map((cl, i) => ({ cl, p: placeOf(cl, i) }));
  const pinOf = (id) => {
    const card = cards.find((x) => x.cl.id === id);
    return card && { x: card.p.x + CARD_W / 2, y: card.p.y + 8 };
  };
  const height = Math.max(560, ...cards.map((x) => x.p.y + 190));

  return (
    <div>
      <div className="mb-3 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        {closed ? 'Your board, as you left it.' : holding ? 'Now tap a suspect to tie the string. Esc to drop it.' : 'Drag the clues around. Tap a red pin, then a suspect, to tie a string. Tap a string to cut it.'}
      </div>
      <div
        ref={board}
        onPointerMove={(e) => {
          if (drag.current) {
            const p = local(e);
            setPos((prev) => ({ ...prev, [drag.current.id]: { x: Math.max(0, Math.min(width - CARD_W, p.x - drag.current.dx)), y: Math.max(TOP - 20, p.y - drag.current.dy) } }));
          } else if (holding) setCursor(local(e));
        }}
        onPointerUp={() => {
          if (drag.current) {
            drag.current = null;
            savePos(pos);
          }
        }}
        onClick={() => holding && setHolding(null)}
        className="relative w-full overflow-hidden rounded-sm border-[10px] border-[#3a2714] shadow-[inset_0_0_80px_rgba(0,0,0,0.7)]"
        style={{
          height,
          background: 'radial-gradient(circle at 20% 30%, rgba(0,0,0,0.15) 1px, transparent 1.5px) 0 0/9px 9px, radial-gradient(circle at 70% 60%, rgba(255,255,255,0.05) 1px, transparent 1.5px) 0 0/13px 13px, #6b4a2b',
        }}
      >
        {/* suspects across the top */}
        <div className="absolute inset-x-0 top-4 flex justify-center gap-3 px-3 sm:gap-6">
          {c.suspects.map((s) => {
            const n = links.filter((l) => l.suspect === s.id).length;
            return (
              <button
                key={s.id}
                ref={(el) => (suspectRefs.current[s.id] = el)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (holding && !closed) {
                    toggleLink(holding, s.id);
                    setHolding(null);
                  }
                }}
                className={`relative w-[17%] max-w-[112px] rotate-[-1deg] bg-[#e9e1cf] p-1.5 pb-2 shadow-lg transition even:rotate-[1.5deg] ${holding ? 'ring-2 ring-blood-bright hover:-translate-y-1' : ''}`}
              >
                <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-blood-bright shadow" />
                <Portrait id={s.portraitId} name={s.name} gender={s.gender} className="aspect-[4/5] w-full" />
                <div className="mt-1 truncate text-center font-type text-[9px] font-bold uppercase tracking-wider text-ink">{s.name.split(' ').at(-1)}</div>
                {n > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-blood px-1.5 font-type text-[10px] text-paper">{n}</span>}
              </button>
            );
          })}
        </div>

        {/* strings */}
        <svg className="pointer-events-none absolute inset-0 z-[60] h-full w-full" aria-hidden="true">
          {links.map((l) => {
            const a = pinOf(l.clue);
            const b = anchors[l.suspect];
            if (!a || !b) return null;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2 + 24; // a little slack in the string
            const d = `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`;
            return (
              <g key={`${l.clue}-${l.suspect}`} className="pointer-events-auto cursor-pointer" onClick={(e) => { e.stopPropagation(); if (!closed) toggleLink(l.clue, l.suspect); }}>
                <path d={d} stroke="transparent" strokeWidth="10" fill="none" />
                <path d={d} stroke="#b3121c" strokeWidth="2.2" fill="none" style={{ filter: 'drop-shadow(0 2px 1px rgba(0,0,0,0.5))' }} />
              </g>
            );
          })}
          {holding && cursor && pinOf(holding) && <line x1={pinOf(holding).x} y1={pinOf(holding).y} x2={cursor.x} y2={cursor.y} stroke="#e0313c" strokeWidth="2" strokeDasharray="5 4" />}
        </svg>

        {/* clue cards */}
        {cards.map(({ cl, p }) => (
          <div
            key={cl.id}
            onPointerDown={(e) => {
              if (closed || e.target.closest('[data-pin]')) return;
              const q = local(e);
              drag.current = { id: cl.id, dx: q.x - p.x, dy: q.y - p.y };
              setOrder((o) => [...o.filter((x) => x !== cl.id), cl.id]);
            }}
            className={`absolute touch-none select-none bg-[#d9ccb2] p-3 text-ink shadow-[0_10px_20px_rgba(0,0,0,0.5)] ${closed ? '' : 'cursor-grab active:cursor-grabbing'} ${holding === cl.id ? 'ring-2 ring-blood-bright' : ''}`}
            style={{ left: p.x, top: p.y, width: CARD_W, zIndex: 1 + order.indexOf(cl.id), transform: `rotate(${((cl.id.charCodeAt(1) * 7) % 5) - 2}deg)` }}
          >
            <button
              data-pin
              onClick={(e) => {
                e.stopPropagation();
                if (closed) return;
                click();
                setHolding(holding === cl.id ? null : cl.id);
                setCursor(null);
              }}
              aria-label={`Tie a string from ${cl.title}`}
              className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-[#5a0a0f] bg-blood-bright shadow hover:scale-125"
            />
            <div className="font-type text-[9px] uppercase tracking-[0.25em] text-ink/60">Exhibit {cl.id.toUpperCase()}</div>
            <div className="mt-1 font-display text-base leading-tight">{cl.title}</div>
            <p className="mt-1 line-clamp-3 font-type text-[11px] leading-snug text-ink/75">{cl.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
