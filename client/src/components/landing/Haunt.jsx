import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { thud } from '../../lib/dread.js';

const WHISPERS = [
  'turn around',
  "you shouldn't be here",
  'it saw you',
  'behind you',
  'he is still in the house',
  'why did you come back',
  "don't look at the window",
  'we can hear you breathing',
];

const rand = (a, b) => a + Math.random() * (b - a);

/** Ambient haunting: whispers, power cuts with a figure, heartbeat edges, tab title. */
export default function Haunt({ active }) {
  const whisperRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = [];

    // whispers
    const whisper = () => {
      const el = whisperRef.current;
      if (el) {
        el.textContent = WHISPERS[Math.floor(Math.random() * WHISPERS.length)];
        gsap.set(el, { left: `${rand(8, 70)}%`, top: `${rand(15, 80)}%`, rotate: rand(-8, 8) });
        gsap.fromTo(el, { autoAlpha: 0, filter: 'blur(6px)' }, { autoAlpha: 0.55, filter: 'blur(0px)', duration: 1.4, yoyo: true, repeat: 1, repeatDelay: 1.2 });
      }
      timers.push(setTimeout(whisper, rand(7000, 13000)));
    };
    timers.push(setTimeout(whisper, 5000));

    // power cuts — lights die, something is standing there, lights come back
    const powerCut = () => {
      if (!reduce) {
        thud();
        gsap
          .timeline()
          .set('.haunt-figure', { left: `${rand(10, 80)}%` })
          .set('.haunt-black', { autoAlpha: 1 })
          .set('.haunt-figure', { autoAlpha: 0.9 }, 0.12)
          .set('.haunt-figure', { autoAlpha: 0 }, 0.3)
          .set('.haunt-black', { autoAlpha: 0 }, 0.38)
          .set('.haunt-black', { autoAlpha: 1 }, 0.46)
          .set('.haunt-black', { autoAlpha: 0 }, 0.52);
      }
      timers.push(setTimeout(powerCut, rand(16000, 28000)));
    };
    timers.push(setTimeout(powerCut, 9000));

    // the tab knows when you leave
    const title = document.title;
    const onVis = () => {
      document.title = document.hidden ? 'Come back… we are waiting' : title;
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      timers.forEach(clearTimeout);
      document.removeEventListener('visibilitychange', onVis);
      document.title = title;
    };
  }, [active]);

  return (
    <>
      {/* heartbeat at the edges — speed and strength set from scroll (--beat, --dread) */}
      <div className="heartbeat pointer-events-none fixed inset-0 z-[55]" />

      <div ref={whisperRef} className="pointer-events-none fixed z-[56] font-scrawl text-[clamp(14px,2vw,22px)] text-blood-bright opacity-0" />

      <div className="haunt-black pointer-events-none fixed inset-0 z-[82] bg-black" style={{ opacity: 0, visibility: 'hidden' }}>
        <svg className="haunt-figure absolute bottom-0 h-[78vh] -translate-x-1/2 opacity-0" viewBox="0 0 120 300" aria-hidden="true">
          <defs>
            <linearGradient id="fig" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3a1012" />
              <stop offset="100%" stopColor="#120405" />
            </linearGradient>
          </defs>
          <path d="M60 18 C74 18 80 30 80 44 C80 58 72 68 60 68 C48 68 40 58 40 44 C40 30 46 18 60 18Z M36 80 C48 72 72 72 84 80 C98 92 102 150 98 200 L104 300 L16 300 L22 200 C18 150 22 92 36 80Z" fill="url(#fig)" />
          <circle cx="53" cy="44" r="2.2" fill="#ff2323" />
          <circle cx="67" cy="44" r="2.2" fill="#ff2323" />
        </svg>
      </div>
    </>
  );
}
