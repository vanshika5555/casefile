import { useEffect, useState } from 'react';

const LINES = [
  'Choosing a house nobody should visit…',
  'Inviting the guests…',
  'Deciding who dies tonight…',
  'Giving everyone a reason to want it…',
  'Choosing the killer…',
  'Teaching the suspects to lie…',
  'Hiding the evidence…',
  'Sealing the truth file…',
];

export default function GeneratingOverlay() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => Math.min(n + 1, LINES.length - 1)), 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-ink/95 px-6 text-center backdrop-blur-sm" role="status" aria-live="polite">
      <div className="lamp flicker pointer-events-none absolute inset-x-0 top-0 h-[60vh]" />
      <span className="eyes" style={{ fontSize: 16, position: 'relative', '--b': '5s', '--bd': '0.5s' }} />
      <div className="mt-10 font-type text-xs uppercase tracking-[0.5em] text-blood-bright">A new case is being written</div>
      <p key={i} className="mt-5 min-h-[3rem] max-w-md animate-[fadein_0.8s_ease] font-display text-2xl text-paper sm:text-3xl">
        {LINES[i]}
      </p>
      <div className="mt-10 h-px w-56 overflow-hidden bg-ash">
        <div className="h-full bg-blood-bright transition-all duration-[2600ms] ease-linear" style={{ width: `${((i + 1) / LINES.length) * 100}%` }} />
      </div>
      <p className="mt-6 font-type text-[10px] uppercase tracking-[0.3em] text-smoke">This takes 10–40 seconds. Don't close the door.</p>
    </div>
  );
}
