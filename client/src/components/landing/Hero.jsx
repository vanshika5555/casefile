import { useEffect, useRef, useState } from 'react';

const LINE = 'Every case is new. Every suspect lies. One of them is still in the house.';

const DRIPS = [
  { left: '6%', w: 10, h: '18vh', d: 14, delay: 0.5 },
  { left: '14%', w: 6, h: '9vh', d: 10, delay: 2 },
  { left: '31%', w: 14, h: '26vh', d: 18, delay: 1 },
  { left: '47%', w: 7, h: '12vh', d: 12, delay: 3.5 },
  { left: '63%', w: 11, h: '21vh', d: 16, delay: 0 },
  { left: '77%', w: 6, h: '8vh', d: 9, delay: 4 },
  { left: '88%', w: 13, h: '30vh', d: 20, delay: 1.5 },
];

const EYES = [
  { left: '8%', top: '62%', size: 14, b: 9, bd: 1 },
  { left: '86%', top: '38%', size: 11, b: 11, bd: 4 },
  { left: '72%', top: '78%', size: 16, b: 8, bd: 6 },
  { left: '22%', top: '24%', size: 9, b: 13, bd: 2.5 },
];

function useTypewriter(text, speed = 45) {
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
    }, speed + Math.random() * 30);
    return () => clearInterval(id);
  }, [text, speed]);
  return out;
}

/** flashlight follows the pointer; wanders on its own when idle (and on phones) */
function useFlashlight(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lastMove = 0;
    let raf;
    const set = (x, y) => {
      el.style.setProperty('--mx', `${x}px`);
      el.style.setProperty('--my', `${y}px`);
    };
    const onMove = (e) => {
      lastMove = performance.now();
      set(e.clientX, e.clientY);
    };
    const wander = (t) => {
      if (t - lastMove > 2500) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        set(w * (0.5 + Math.sin(t / 2300) * 0.38), h * (0.45 + Math.sin(t / 1700 + 1) * 0.3));
      }
      raf = requestAnimationFrame(wander);
    };
    window.addEventListener('pointermove', onMove);
    raf = requestAnimationFrame(wander);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}

export default function Hero() {
  const typed = useTypewriter(LINE);
  const root = useRef(null);
  useFlashlight(root);

  return (
    <div ref={root} className="relative h-full w-full overflow-hidden bg-ink">
      <div className="hero-bg absolute inset-0">
        <div className="lamp flicker absolute inset-x-0 -top-10 h-[85vh]" />

        {/* written on the wall — only the flashlight finds it */}
        <div className="absolute left-[6%] top-[14%] -rotate-12 font-scrawl text-[clamp(28px,6vw,80px)] text-blood/80">I SEE YOU</div>
        <div className="absolute bottom-[12%] right-[5%] rotate-6 font-scrawl text-[clamp(24px,5vw,64px)] text-blood/70">GET OUT</div>
        <div className="absolute right-[18%] top-[30%] rotate-3 font-scrawl text-[clamp(14px,2vw,26px)] text-blood/60">he never left</div>
        <div className="absolute bottom-[30%] left-[30%] -rotate-6 font-scrawl text-[clamp(14px,2vw,24px)] text-blood/60">behind you</div>
        <div className="absolute inset-0 flex items-center justify-center font-sc text-[38vw] leading-none text-paper/[0.03] select-none">0413</div>

        <div className="darkness absolute inset-0" />
        <div className="vignette absolute inset-0" />

        {EYES.map((e, i) => (
          <span
            key={i}
            className="eyes"
            style={{ left: e.left, top: e.top, fontSize: e.size, '--b': `${e.b}s`, '--bd': `${e.bd}s` }}
          />
        ))}
      </div>

      {/* blood running down from the top */}
      <div className="hero-drips pointer-events-none absolute inset-x-0 top-0 z-[5]">
        {DRIPS.map((d, i) => (
          <span
            key={i}
            className="drip"
            style={{ left: d.left, width: d.w, height: d.h, '--d': `${d.d}s`, '--delay': `${d.delay}s` }}
          />
        ))}
      </div>

      <div className="hero-copy relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-center px-6 sm:px-10">
        <div className="stamp jitter mb-8 w-fit">Case #0413 · Unsolved</div>
        <h1 className="font-display text-5xl leading-[0.95] sm:text-7xl lg:text-8xl">
          <span className="glitch" data-text="Somebody here">Somebody here</span>
          <br />
          <span className="relative inline-block italic text-blood-bright">
            is lying.
            <span className="drip" style={{ left: '22%', top: '88%', width: 5, height: 44, '--d': '9s', '--delay': '3s' }} />
            <span className="drip" style={{ left: '61%', top: '88%', width: 7, height: 70, '--d': '12s', '--delay': '4.5s' }} />
            <span className="drip" style={{ left: '84%', top: '88%', width: 4, height: 30, '--d': '8s', '--delay': '6s' }} />
          </span>
        </h1>
        <p className="caret mt-10 min-h-[3.5rem] max-w-xl font-type text-lg text-paper-dim sm:text-xl">{typed}</p>
      </div>

      {/* magnifying glass — the next scene appears inside its lens */}
      <div className="hero-lens pointer-events-none absolute left-1/2 top-[55%] z-20 h-0 w-0 opacity-0">
        <div className="lens-ring absolute left-0 top-0 rounded-full border-[6px] border-paper/70 shadow-[0_0_60px_rgba(196,20,31,0.35),inset_0_0_40px_rgba(0,0,0,0.8)]" />
        <div className="lens-handle absolute left-0 top-0 -mt-1.5 h-3 w-24 origin-left rounded-full bg-gradient-to-r from-paper/70 to-brass" />
      </div>

      <div className="scroll-cue absolute inset-x-0 bottom-8 z-10 flex flex-col items-center gap-3 font-type text-xs uppercase tracking-[0.35em] text-smoke">
        <span className="flicker">Scroll to investigate</span>
        <span className="scroll-line h-10 w-px bg-gradient-to-b from-blood-bright to-transparent" />
      </div>
    </div>
  );
}
