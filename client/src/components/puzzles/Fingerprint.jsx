import { useState } from 'react';

function Print({ paths, rotate = 0, className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width="100" height="100" fill="#e9e1cf" />
      <g transform={`rotate(${rotate} 50 50)`} fill="none" stroke="#2a201a" strokeWidth="1.25" strokeLinecap="round">
        {paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

export default function Fingerprint({ params, submit, busy, hint }) {
  const ruledOut = hint?.data?.ruledOut || [];
  const [wrong, setWrong] = useState([]);
  const pick = async (i) => {
    if (busy || wrong.includes(i)) return;
    const ok = await submit(String(i));
    if (!ok) setWrong((w) => [...w, i]);
  };
  return (
    <div className="flex flex-col items-center">
      <div className="font-type text-[10px] uppercase tracking-[0.3em] text-smoke">Lifted from the scene</div>
      <div className="mt-2 w-40 rotate-[-3deg] border-8 border-[#e9e1cf] shadow-2xl sm:w-48">
        <Print paths={params.target} rotate={params.rotations[0]} className="w-full" />
      </div>
      <div className="mt-8 font-type text-[10px] uppercase tracking-[0.3em] text-smoke">Which hand left it? (prints may be turned)</div>
      <div className="mt-3 grid grid-cols-4 gap-3">
        {params.candidates.map((paths, i) => (
          <button
            key={i}
            onClick={() => pick(i)}
            disabled={busy}
            className={`relative w-20 border-4 transition sm:w-28 ${wrong.includes(i) || ruledOut.includes(i) ? 'border-blood opacity-40' : 'border-[#e9e1cf] hover:-translate-y-1 hover:border-blood-bright'}`}
          >
            <Print paths={paths} rotate={params.rotations[i + 1]} className="w-full" />
            <span className="absolute left-1 top-0.5 font-type text-[11px] font-bold text-ink/70">{i + 1}</span>
            {wrong.includes(i) && <span className="absolute inset-0 flex items-center justify-center font-display text-5xl text-blood">✕</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
