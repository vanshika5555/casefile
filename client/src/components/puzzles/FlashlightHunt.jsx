import { useEffect, useRef, useState } from 'react';
import { roomUrl } from '../../lib/assets.js';

export default function FlashlightHunt({ params, submit, hint }) {
  const beam = (params.beam || 1) * (hint?.assist ? 1.7 : 1);
  const box = useRef(null);
  const [light, setLight] = useState({ x: 0.5, y: 0.5 });
  const [found, setFound] = useState([]);
  const done = found.length === params.spots.length;

  useEffect(() => {
    if (done) submit('solved');
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const pos = (e) => {
    const r = box.current.getBoundingClientRect();
    const p = e.touches?.[0] || e;
    return { x: (p.clientX - r.left) / r.width, y: (p.clientY - r.top) / r.height };
  };

  const click = (e) => {
    const p = pos(e);
    setLight(p);
    const hit = params.spots.findIndex((s, i) => !found.includes(i) && Math.hypot((s.x - p.x) * 1.78, s.y - p.y) < 0.07 * Math.max(1, beam));
    if (hit >= 0) setFound((f) => [...f, hit]);
  };

  return (
    <div className="flex flex-col items-center">
      <div
        ref={box}
        onPointerMove={(e) => setLight(pos(e))}
        onClick={click}
        className="relative aspect-[16/9] w-full max-w-2xl cursor-crosshair touch-none overflow-hidden rounded-sm border border-ash select-none"
      >
        <img src={roomUrl(params.roomId)} alt="" draggable="false" className="h-full w-full object-cover" />
        {params.spots.map((s, i) => (
          <span
            key={i}
            className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${found.includes(i) ? 'bg-blood-bright ring-4 ring-blood-bright/40' : `glow-pulse bg-[#fff6d8] ${hint?.assist ? 'shadow-[0_0_22px_10px_rgba(255,240,200,0.95)]' : 'shadow-[0_0_10px_4px_rgba(255,240,200,0.8)]'}`}`}
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
          />
        ))}
        {!done && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: `radial-gradient(circle at ${light.x * 100}% ${light.y * 100}%, transparent 0, transparent ${9 * beam}%, rgba(3,3,3,0.92) ${17 * beam}%, rgba(3,3,3,0.985) 100%)` }}
          />
        )}
      </div>
      <div className="mt-4 flex gap-2">
        {params.spots.map((_, i) => (
          <span key={i} className={`h-3 w-3 rounded-full border ${i < found.length ? 'border-blood-bright bg-blood-bright' : 'border-smoke'}`} />
        ))}
      </div>
      <p className="mt-2 font-type text-xs text-smoke">Move your light. Click whatever glints.</p>
    </div>
  );
}
