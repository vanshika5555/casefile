import { Link } from 'react-router';

const EYES = [
  { left: '7%', top: '22%', size: 12, b: 9, bd: 1 },
  { left: '88%', top: '64%', size: 14, b: 11, bd: 4 },
  { left: '14%', top: '80%', size: 9, b: 8, bd: 6 },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-24">
      <div className="lamp flicker pointer-events-none absolute inset-x-0 -top-10 h-[80vh]" />
      <div className="vignette absolute inset-0" />
      {EYES.map((e, i) => (
        <span key={i} className="eyes" style={{ left: e.left, top: e.top, fontSize: e.size, '--b': `${e.b}s`, '--bd': `${e.bd}s` }} />
      ))}

      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-6 pt-5 sm:px-10">
        <Link to="/" className="font-sc text-xl tracking-[0.25em]">
          CASE<span className="text-blood-bright">FILE</span>
        </Link>
      </header>

      <section className="relative z-10 w-full max-w-md">
        <div className="relative rounded-sm border border-ash bg-soot/95 p-7 shadow-[0_30px_80px_rgba(0,0,0,0.7)] sm:p-9">
          <div className="absolute -top-3 left-7 bg-soot px-2 font-type text-[10px] uppercase tracking-[0.4em] text-blood-bright">Blackwood Estate</div>
          <h1 className="font-display text-4xl leading-tight">
            <span className="glitch" data-text={title}>{title}</span>
          </h1>
          {subtitle && <p className="mt-2 font-type text-sm text-paper-dim">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center font-type text-sm text-smoke">{footer}</div>}
      </section>
    </main>
  );
}
