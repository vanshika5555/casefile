import { useEffect, useRef, useState } from 'react';
import { roomUrl } from '../../lib/assets.js';
import { buzz, chime, click } from '../../lib/sfx.js';

/* small line drawings, 24×24, so they sit in the painting rather than on it */
export const ICONS = {
  key: <><circle cx="7" cy="12" r="4" /><path d="M11 12h11M18 12v3M21 12v2" /></>,
  ring: <><circle cx="12" cy="15" r="6" /><path d="M9 7l3-4 3 4-3 2z" /></>,
  knife: <path d="M3 21l7-7M10 14L19 3c1 3 0 6-3 9l-3 2z" />,
  glasses: <><circle cx="6" cy="14" r="4" /><circle cx="18" cy="14" r="4" /><path d="M10 14h4M2 12l2-4M22 12l-2-4" /></>,
  watch: <><circle cx="12" cy="14" r="7" /><path d="M12 14v-4M12 14l3 2M10 4h4M12 4v3" /></>,
  feather: <path d="M20 4C10 4 5 12 4 20M20 4c-2 8-8 12-14 12M8 16l4-1" />,
  skull: <><path d="M5 11a7 7 0 0 1 14 0v4l-2 1v3H7v-3l-2-1z" /><circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" /></>,
  candle: <><rect x="9" y="9" width="6" height="12" /><path d="M12 9V7M12 3c1.5 1.5 1.5 3 0 3s-1.5-1.5 0-3z" /></>,
  coin: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="5" /></>,
  bottle: <path d="M10 3h4v4l3 4v10H7V11l3-4zM8 14h8" />,
  scissors: <><circle cx="6" cy="18" r="3" /><circle cx="18" cy="18" r="3" /><path d="M8 16L19 3M16 16L5 3" /></>,
  spoon: <><ellipse cx="12" cy="6" rx="4" ry="5" /><path d="M12 11v11" /></>,
};
const NAMES = { key: 'a brass key', ring: 'a wedding ring', knife: 'a small knife', glasses: 'reading glasses', watch: 'a pocket watch', feather: 'a quill feather', skull: 'a tiny skull', candle: 'a candle stub', coin: 'an old coin', bottle: 'a poison bottle', scissors: 'scissors', spoon: 'a silver spoon' };

export default function HiddenObjects({ params, submit, hint }) {
  const [found, setFound] = useState([]);
  const [misses, setMisses] = useState(0);
  const [miss, setMiss] = useState(null);
  const [shimmer, setShimmer] = useState(false);
  const box = useRef(null);
  const targets = new Set(params.find);
  const done = found.length === params.find.length;

  useEffect(() => {
    if (!done) return;
    chime();
    const t = setTimeout(() => submit('solved'), 800);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hint?.assist) return;
    setShimmer(true);
    const t = setTimeout(() => setShimmer(false), 2600);
    return () => clearTimeout(t);
  }, [hint?.assist]);

  const tap = (e, item) => {
    e.stopPropagation();
    if (done) return;
    if (targets.has(item.id) && !found.includes(item.id)) {
      click();
      setFound((f) => [...f, item.id]);
    } else missAt(e);
  };
  const missAt = (e) => {
    if (done) return;
    const r = box.current.getBoundingClientRect();
    buzz();
    setMisses((m) => m + 1);
    setMiss({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, k: Date.now() });
  };

  return (
    <div className="flex flex-col items-center">
      <div ref={box} onClick={missAt} className="relative aspect-[16/9] w-full max-w-2xl cursor-zoom-in overflow-hidden rounded-sm border border-ash select-none">
        <img src={roomUrl(params.roomId)} alt="" draggable="false" className="h-full w-full object-cover brightness-[0.85]" />
        {params.items.map((it) => {
          const got = found.includes(it.id);
          return (
            <button
              key={it.id}
              onClick={(e) => tap(e, it)}
              aria-label={targets.has(it.id) ? `Possible object` : 'Object'}
              className="absolute -translate-x-1/2 -translate-y-1/2 p-1"
              style={{ left: `${it.x * 100}%`, top: `${it.y * 100}%`, width: `${it.s * 100}%` }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke={got ? '#ff5a5f' : '#d9c79c'}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="block w-full transition"
                style={{
                  transform: `rotate(${it.rot}deg)`,
                  opacity: got ? 1 : params.alpha,
                  filter: shimmer && targets.has(it.id) && !got ? 'drop-shadow(0 0 6px #ffd27a) drop-shadow(0 0 2px #fff)' : 'drop-shadow(0 1px 1px rgba(0,0,0,0.8))',
                }}
              >
                {ICONS[it.id]}
              </svg>
              {got && <span className="absolute inset-0 -m-1 rounded-full border-2 border-blood-bright" />}
            </button>
          );
        })}
        {miss && (
          <span key={miss.k} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 animate-[fadein_0.2s_ease] font-type text-[10px] uppercase tracking-widest text-smoke" style={{ left: `${miss.x * 100}%`, top: `${miss.y * 100}%` }}>
            nothing
          </span>
        )}
      </div>

      <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 font-display text-lg">
        {params.find.map((id) => (
          <li key={id} className={found.includes(id) ? 'text-smoke line-through decoration-blood-bright decoration-2' : 'text-paper'}>
            {NAMES[id]}
          </li>
        ))}
      </ul>
      <p className="mt-2 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">
        {found.length} / {params.find.length} found · {misses} wrong taps · not everything you see is on the list
      </p>
    </div>
  );
}
