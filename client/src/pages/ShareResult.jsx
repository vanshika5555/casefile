import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Loading } from '../components/auth/RequireAuth.jsx';

/** the public page behind a shared result link: the card, no spoilers, and a way in */
export default function ShareResult() {
  const { id } = useParams();
  const { isAuthed } = useAuth();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/share/${id}`, { auth: false })
      .then((d) => setS(d.share))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="font-display text-3xl">{error}</p>
        <Link to="/" className="font-type text-xs uppercase tracking-[0.3em] text-blood-bright">Enter CASEFILE →</Link>
      </main>
    );
  if (!s) return <Loading label="Opening the file…" />;

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 py-16">
      <div className="vignette pointer-events-none fixed inset-0" />
      <div className="relative z-10 w-full max-w-3xl text-center">
        <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">A detective's report</div>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">
          {s.player?.displayName || 'A detective'} {s.correct ? 'caught the killer' : 'let the killer escape'}.
        </h1>
        <img src={`/api/share/${s.id}/card.png`} alt={`${s.title}: ${s.score} points`} className="mx-auto mt-8 w-full rounded-sm border border-ash shadow-2xl" />
        <p className="mx-auto mt-6 max-w-lg font-type text-sm text-paper-dim">
          {s.daily ? `This was the daily case for ${s.daily}. Everyone plays the same one. ` : ''}No spoilers here: the killer's name stays in the file.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link to={isAuthed ? '/cases' : '/signup'} className="rounded-sm border border-blood-bright bg-blood px-7 py-3.5 font-type text-xs uppercase tracking-[0.3em] text-paper shadow-[0_0_40px_rgba(196,20,31,0.35)] hover:bg-blood-bright">
            {s.daily ? 'Play tonight’s case' : 'Solve your own case'}
          </Link>
          <Link to="/" className="rounded-sm border border-ash px-7 py-3.5 font-type text-xs uppercase tracking-[0.3em] text-paper-dim hover:text-paper">What is CASEFILE?</Link>
        </div>
      </div>
    </main>
  );
}
