import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { getLenis } from '../../lib/useLenis.js';
import { startDread, creak } from '../../lib/dread.js';

const LINE = 'You were invited to the Blackwood Estate. Nobody who went inside has come back out.';

export default function EntryGate({ onEnter }) {
  const root = useRef(null);
  const [typed, setTyped] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    document.documentElement.style.overflow = 'hidden';
    const stopLenis = setInterval(() => {
      const l = getLenis();
      if (l) {
        l.stop();
        clearInterval(stopLenis);
      }
    }, 50);

    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setTyped(LINE.slice(0, i));
      if (i >= LINE.length) {
        clearInterval(id);
        setReady(true);
      }
    }, 38);
    return () => {
      clearInterval(id);
      clearInterval(stopLenis);
    };
  }, []);

  const enter = (withSound) => {
    if (withSound) {
      startDread();
      setTimeout(creak, 250);
    }
    gsap
      .timeline({
        onComplete: () => {
          document.documentElement.style.overflow = '';
          getLenis()?.start();
          onEnter();
        },
      })
      .to('.gate-copy', { autoAlpha: 0, y: -20, duration: 0.5 })
      .to('.gate-door-l', { xPercent: -100, duration: 1.6, ease: 'power3.inOut' }, 0.3)
      .to('.gate-door-r', { xPercent: 100, duration: 1.6, ease: 'power3.inOut' }, 0.3)
      .to(root.current, { autoAlpha: 0, duration: 0.3 }, 1.6);
  };

  return (
    <div ref={root} className="fixed inset-0 z-[90]">
      <div className="gate-door-l absolute inset-y-0 left-0 w-1/2 border-r border-blood/40 bg-[#060505]" />
      <div className="gate-door-r absolute inset-y-0 right-0 w-1/2 border-l border-blood/40 bg-[#060505]" />

      <div className="gate-copy absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span className="eyes" style={{ fontSize: 14, position: 'relative', '--b': '6s', '--bd': '1s' }} />
        <div className="mt-10 font-type text-xs uppercase tracking-[0.5em] text-blood-bright">Case #0413</div>
        <p className="caret mt-6 min-h-[4.5rem] max-w-lg font-display text-2xl leading-snug text-paper sm:text-3xl">{typed}</p>

        <div className={`mt-12 flex flex-col items-center gap-4 transition-opacity duration-700 ${ready ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
          <button
            onClick={() => enter(true)}
            className="group rounded-sm border border-blood-bright bg-blood px-9 py-4 font-type uppercase tracking-[0.3em] text-paper shadow-[0_0_50px_rgba(196,20,31,0.4)] transition hover:bg-blood-bright"
          >
            Enter the house
          </button>
          <button onClick={() => enter(false)} className="font-type text-[11px] uppercase tracking-[0.3em] text-smoke underline-offset-4 hover:text-paper hover:underline">
            Enter without sound
          </button>
          <p className="mt-6 max-w-sm font-type text-[10px] uppercase leading-relaxed tracking-[0.2em] text-smoke/80">
            Headphones recommended · Contains flashing images and sudden loud sounds
          </p>
        </div>
      </div>
    </div>
  );
}
