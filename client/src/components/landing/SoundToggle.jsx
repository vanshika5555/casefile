import { useEffect, useState } from 'react';
import { startDread, stopDread } from '../../lib/dread.js';

export default function SoundToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => () => stopDread(), []);

  const toggle = () => {
    if (on) stopDread();
    else startDread();
    setOn(!on);
  };

  return (
    <button
      onClick={toggle}
      className="fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-full border border-ash bg-ink/80 px-4 py-2 font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim backdrop-blur transition hover:border-blood-bright hover:text-paper"
      aria-pressed={on}
    >
      <span className={`h-2 w-2 rounded-full ${on ? 'bg-blood-bright glow-pulse' : 'bg-smoke'}`} />
      {on ? 'Sound on' : 'Sound off · headphones'}
    </button>
  );
}
