import { useState } from 'react';
import { scaresOn, setScares } from '../case/Haunting.jsx';

/** per-browser preferences for how frightening the house is */
export default function HouseSettings() {
  const [scares, setS] = useState(scaresOn());
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-ash bg-soot/60 p-5">
      <div>
        <div className="font-type text-xs uppercase tracking-[0.3em] text-smoke">House settings</div>
        <div className="mt-1 font-display text-xl">Scares while you investigate</div>
        <p className="font-type text-xs text-smoke">Flickering lights, shadows, whispers. Nightmare cases may show you something worse.</p>
      </div>
      <button
        role="switch"
        aria-checked={scares}
        onClick={() => {
          setScares(!scares);
          setS(!scares);
        }}
        className={`relative h-8 w-16 shrink-0 rounded-full border transition ${scares ? 'border-blood-bright bg-blood' : 'border-ash bg-ink'}`}
      >
        <span className={`absolute top-1 h-[22px] w-[22px] rounded-full bg-paper transition-all ${scares ? 'left-9' : 'left-1'}`} />
        <span className="sr-only">Scares {scares ? 'on' : 'off'}</span>
      </button>
    </div>
  );
}
