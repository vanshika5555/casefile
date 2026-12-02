import { useEffect, useState } from 'react';
import SystemStatus from '../components/SystemStatus.jsx';

const LINE = 'Every case is new. Every suspect lies. One of them did it.';

function useTypewriter(text, speed = 42) {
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

const STEPS = [
  { n: '01', t: 'A crime is written', d: 'AI builds a fresh case — victim, scene, timeline, and a sealed truth file nobody sees.' },
  { n: '02', t: 'Question the suspects', d: 'Interrogate each one. They have alibis, motives, secrets — and they will lie to you.' },
  { n: '03', t: 'Name the killer', d: 'Pin the evidence, catch the contradiction, make your accusation. One shot.' },
];

export default function Landing() {
  const typed = useTypewriter(LINE);

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-6xl flex-col px-6 pb-10 pt-6 sm:px-10">
      <div className="lamp pointer-events-none absolute inset-x-0 -top-10 h-[80vh]" />

      <header className="relative z-10 flex items-center justify-between">
        <span className="font-display text-xl font-extrabold tracking-[0.25em]">
          CASE<span className="text-blood-bright">FILE</span>
        </span>
        <span className="font-type text-xs uppercase tracking-widest text-smoke">Build 0.1 · Phase 0</span>
      </header>

      <section className="relative z-10 flex flex-1 flex-col justify-center py-16">
        <div className="stamp mb-8 w-fit">Classified</div>

        <h1 className="font-display text-5xl font-extrabold leading-[0.95] sm:text-7xl lg:text-8xl">
          Somebody here
          <br />
          <em className="font-semibold italic text-blood-bright">is lying.</em>
        </h1>

        <p className="caret mt-8 min-h-[3.5rem] max-w-xl font-type text-lg text-paper-dim sm:text-xl">
          {typed}
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button
            disabled
            className="group relative rounded-sm bg-blood px-7 py-3.5 font-type uppercase tracking-[0.2em] text-paper transition enabled:hover:bg-blood-bright disabled:cursor-not-allowed disabled:opacity-60"
            title="Opens in Phase 2"
          >
            Open a case
          </button>
          <span className="font-type text-xs uppercase tracking-widest text-smoke">
            First case drops in Phase 2
          </span>
        </div>
      </section>

      <section className="relative z-10 grid gap-px overflow-hidden rounded-sm border border-ash bg-ash sm:grid-cols-3">
        {STEPS.map((s) => (
          <article key={s.n} className="bg-soot p-6">
            <div className="font-type text-sm text-blood-bright">{s.n}</div>
            <h2 className="mt-3 font-display text-2xl font-semibold">{s.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-smoke">{s.d}</p>
          </article>
        ))}
      </section>

      <footer className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ash pt-5">
        <SystemStatus />
        <span className="font-type text-xs uppercase tracking-widest text-smoke">© {new Date().getFullYear()} Casefile</span>
      </footer>
    </main>
  );
}
