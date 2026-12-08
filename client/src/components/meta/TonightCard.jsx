import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../lib/api.js';
import Portrait from '../case/Portrait.jsx';
import useCountdown from './useCountdown.js';

export default function TonightCard() {
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const countdown = useCountdown(d?.resetsInMs ?? null);

  useEffect(() => {
    api('/daily')
      .then((r) => setD(r.daily))
      .catch((err) => setError(err.message));
  }, []);

  const play = async () => {
    setBusy(true);
    try {
      const r = await api('/daily/play', { method: 'POST' });
      navigate(`/case/${r.caseId}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (error)
    return <div className="rounded-sm border border-ash bg-soot p-6 font-type text-sm text-smoke">{error}</div>;
  if (!d)
    return <div className="flicker rounded-sm border border-ash bg-soot p-8 font-type text-xs uppercase tracking-[0.35em] text-smoke">Tonight's case is being written…</div>;

  const done = d.mine && d.mine.status !== 'open';
  return (
    <section className="relative overflow-hidden rounded-sm border border-blood-bright/50 bg-[radial-gradient(ellipse_at_top_left,rgba(125,10,16,0.35),transparent_60%)] p-6 shadow-[0_0_60px_rgba(196,20,31,0.15)] sm:p-8">
      <div className="grid items-center gap-6 sm:grid-cols-[140px_1fr_auto]">
        <div className="w-28 sm:w-[140px]">
          <Portrait id={d.victim.portraitId} name={d.victim.name} gender={d.victim.gender} dead className="aspect-[4/5] w-full rounded-sm" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 font-type text-[10px] uppercase tracking-[0.35em]">
            <span className="text-blood-bright">Tonight's case</span>
            <span className="text-smoke">· same for every detective · next in {countdown}</span>
          </div>
          <h2 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">{d.title}</h2>
          <p className="mt-1 font-display text-lg italic text-paper-dim">{d.tagline}</p>
          <p className="mt-3 font-type text-xs uppercase tracking-[0.25em] text-smoke">
            {d.players} detective{d.players === 1 ? '' : 's'} on the case · {d.solved} caught the killer
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          {done ? (
            <>
              <span className={`stamp ${d.mine.status === 'solved' ? '' : 'border-paper-dim text-paper-dim'}`}>{d.mine.status === 'solved' ? `Solved · ${d.mine.score}` : 'Killer escaped'}</span>
              <div className="flex gap-4 font-type text-xs uppercase tracking-[0.25em]">
                <Link to={`/case/${d.mine.id}/reveal`} className="text-paper-dim hover:text-paper">Your result</Link>
                <Link to="/leaderboard" className="text-blood-bright hover:underline">Leaderboard →</Link>
              </div>
            </>
          ) : (
            <>
              <button onClick={play} disabled={busy} className="rounded-sm border border-blood-bright bg-blood px-7 py-3.5 font-type text-xs uppercase tracking-[0.3em] text-paper shadow-[0_0_40px_rgba(196,20,31,0.35)] hover:bg-blood-bright disabled:opacity-60">
                {busy ? 'Opening…' : d.mine ? 'Continue tonight' : 'Play tonight'}
              </button>
              <span className="font-type text-[10px] uppercase tracking-[0.25em] text-smoke">One attempt. Ranked.</span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
