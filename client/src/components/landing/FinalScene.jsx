import { Link } from 'react-router';
import GuestButton from '../auth/GuestButton.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const EYES = [
  { left: '10%', top: '20%', size: 12, b: 7, bd: 0.5 },
  { left: '82%', top: '16%', size: 9, b: 10, bd: 3 },
  { left: '6%', top: '72%', size: 15, b: 9, bd: 5 },
  { left: '88%', top: '68%', size: 13, b: 8, bd: 1.5 },
  { left: '48%', top: '88%', size: 8, b: 12, bd: 7 },
];

export default function FinalScene() {
  const { user, isAuthed } = useAuth();
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-ink">
      <div className="glow-pulse absolute left-1/2 top-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(125,10,16,0.35),transparent_65%)]" />
      <div className="vignette absolute inset-0" />
      {EYES.map((e, i) => (
        <span key={i} className="eyes" style={{ left: e.left, top: e.top, fontSize: e.size, '--b': `${e.b}s`, '--bd': `${e.bd}s` }} />
      ))}

      <div className="final-inner relative z-10 flex flex-col items-center px-6 text-center">
        <div className="stamp jitter">Case #0001</div>
        <h2 className="mt-8 font-display text-5xl leading-[0.95] sm:text-7xl">
          <span className="glitch" data-text="Someone has been">Someone has been</span>
          <br />
          <em className="italic text-blood-bright">waiting for you.</em>
        </h2>
        <p className="mt-6 max-w-md font-type text-paper-dim">Five suspects. One truth file. No two cases ever the same. No one leaves until it's solved.</p>
        <div className="mt-10 flex flex-col items-center gap-3">
          {isAuthed ? (
            <>
              <Link
                to="/cases"
                className="rounded-sm border border-blood-bright bg-blood px-8 py-4 font-type uppercase tracking-[0.25em] text-paper shadow-[0_0_40px_rgba(196,20,31,0.35)] transition hover:bg-blood-bright"
              >
                Open a case
              </Link>
              <span className="font-type text-xs uppercase tracking-widest text-smoke">Welcome back, {user.displayName}. They've been waiting.</span>
            </>
          ) : (
            <>
              <Link
                to="/signup"
                className="rounded-sm border border-blood-bright bg-blood px-8 py-4 font-type uppercase tracking-[0.25em] text-paper shadow-[0_0_40px_rgba(196,20,31,0.35)] transition hover:bg-blood-bright"
              >
                Sign the guest book
              </Link>
              <GuestButton className="rounded-sm border border-ash px-6 py-3 font-type text-xs uppercase tracking-[0.25em] text-paper-dim transition hover:border-paper hover:text-paper">
                Just looking? Play as a guest
              </GuestButton>
              <Link to="/login" className="font-type text-xs uppercase tracking-widest text-smoke hover:text-paper">
                Already inside? Return to the house
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
