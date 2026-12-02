import { useEffect, useState } from 'react';

const LINE = 'Every case is new. Every suspect lies. One of them did it.';

function useTypewriter(text, speed = 40) {
  const [out, setOut] = useState('');
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOut(text);
      return;
    }
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return out;
}

export default function Hero() {
  const typed = useTypewriter(LINE);

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <div className="hero-bg absolute inset-0">
        <div className="lamp absolute inset-x-0 -top-10 h-[85vh]" />
        <div className="absolute inset-0 flex items-center justify-center font-display text-[38vw] font-extrabold leading-none text-paper/[0.025] select-none">
          0413
        </div>
        <div className="vignette absolute inset-0" />
      </div>

      <div className="hero-copy relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-center px-6 sm:px-10">
        <div className="stamp mb-8 w-fit">Classified</div>
        <h1 className="font-display text-5xl font-extrabold leading-[0.95] sm:text-7xl lg:text-8xl">
          Somebody here
          <br />
          <em className="font-semibold italic text-blood-bright">is lying.</em>
        </h1>
        <p className="caret mt-8 min-h-[3.5rem] max-w-xl font-type text-lg text-paper-dim sm:text-xl">{typed}</p>
      </div>

      {/* magnifying glass — the next scene appears inside its lens */}
      <div className="hero-lens pointer-events-none absolute left-1/2 top-[55%] z-20 h-0 w-0 opacity-0">
        <div className="lens-ring absolute left-0 top-0 rounded-full border-[6px] border-paper/80 shadow-[0_0_60px_rgba(232,220,196,0.25),inset_0_0_30px_rgba(0,0,0,0.6)]" />
        <div className="lens-handle absolute left-0 top-0 -mt-1.5 h-3 w-24 origin-left rounded-full bg-gradient-to-r from-paper/80 to-brass" />
      </div>

      <div className="scroll-cue absolute inset-x-0 bottom-8 z-10 flex flex-col items-center gap-3 font-type text-xs uppercase tracking-[0.35em] text-smoke">
        Scroll to investigate
        <span className="scroll-line h-10 w-px bg-gradient-to-b from-blood-bright to-transparent" />
      </div>
    </div>
  );
}
