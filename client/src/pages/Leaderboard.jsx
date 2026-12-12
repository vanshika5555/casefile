import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api.js';
import AppHeader from '../components/AppHeader.jsx';
import Avatar from '../components/auth/Avatar.jsx';

const medal = ['text-blood-bright', 'text-paper', 'text-brass'];
const fmtTime = (s) => (s == null ? '—' : s < 3600 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`);
const shiftDate = (d, n) => {
  const x = new Date(`${d}T12:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
const prettyDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export default function Leaderboard() {
  const [tab, setTab] = useState('daily');
  const [scope, setScope] = useState('everyone');
  const [date, setDate] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [today, setToday] = useState(null);

  useEffect(() => {
    setData(null);
    setError('');
    const q = new URLSearchParams({ ...(tab === 'daily' && date ? { date } : {}), ...(scope === 'friends' ? { scope } : {}) }).toString();
    const path = `/leaderboard/${tab === 'daily' ? 'daily' : 'all-time'}${q ? `?${q}` : ''}`;
    api(path)
      .then((d) => {
        setData(d);
        if (tab === 'daily' && !date) setToday(d.date);
      })
      .catch((err) => setError(err.message));
  }, [tab, date, scope]);

  const shownDate = data?.date || date;

  return (
    <main className="relative min-h-dvh overflow-hidden pb-20">
      <div className="lamp flicker pointer-events-none absolute inset-x-0 -top-10 h-[60vh]" />
      <div className="vignette pointer-events-none fixed inset-0" />
      <AppHeader />

      <section className="relative z-10 mx-auto max-w-4xl px-6 py-14 sm:px-10">
        <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">The board</div>
        <h1 className="mt-2 font-display text-5xl sm:text-6xl">
          <span className="glitch" data-text="Leaderboard">Leaderboard</span>
        </h1>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex rounded-sm border border-ash p-1">
            {[
              ['daily', 'Tonight'],
              ['all', 'All time'],
            ].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`rounded-sm px-5 py-2 font-type text-xs uppercase tracking-[0.25em] transition ${tab === k ? 'bg-blood text-paper' : 'text-smoke hover:text-paper'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex rounded-sm border border-ash p-1">
            {[
              ['everyone', 'Everyone'],
              ['friends', 'Friends'],
            ].map(([k, label]) => (
              <button key={k} onClick={() => setScope(k)} className={`rounded-sm px-4 py-2 font-type text-xs uppercase tracking-[0.25em] transition ${scope === k ? 'bg-paper text-ink' : 'text-smoke hover:text-paper'}`}>
                {label}
              </button>
            ))}
          </div>
          {tab === 'daily' && shownDate && (
            <div className="flex items-center gap-3 font-type text-xs uppercase tracking-[0.2em]">
              <button onClick={() => setDate(shiftDate(shownDate, -1))} className="px-2 text-smoke hover:text-paper" aria-label="Previous day">◀</button>
              <span className="text-paper">{shownDate === today ? 'Tonight' : prettyDate(shownDate)}</span>
              <button onClick={() => setDate(shiftDate(shownDate, 1))} disabled={!today || shownDate >= today} className="px-2 text-smoke hover:text-paper disabled:opacity-30" aria-label="Next day">▶</button>
            </div>
          )}
        </div>

        {data?.me && (
          <div className="mt-6 flex items-center justify-between rounded-sm border border-blood-bright/50 bg-blood/15 px-5 py-4 font-type text-sm">
            <span className="text-paper-dim">{data.me.playing ? 'You are still on the case.' : `Your rank: `}{!data.me.playing && <strong className="text-paper">#{data.me.rank}</strong>}</span>
            {!data.me.playing && <span className="font-display text-2xl text-blood-bright">{data.me.score}</span>}
          </div>
        )}

        {error && <p className="mt-8 font-type text-sm text-blood-bright">{error}</p>}
        {!data && !error && <p className="flicker mt-10 font-type text-xs uppercase tracking-[0.35em] text-smoke">Counting the bodies…</p>}

        {data && data.rows.length === 0 && (
          <div className="mt-10 rounded-sm border border-dashed border-ash p-10 text-center">
            <p className="font-display text-3xl text-paper-dim">{scope === 'friends' && data.circle <= 1 ? 'You are not following anyone yet.' : 'No one has named a killer yet.'}</p>
            {scope === 'friends' && data.circle <= 1 && <p className="mt-2 font-type text-sm text-smoke">Open a detective from the Everyone board and follow them. Your friends board is you plus everyone you follow.</p>}
            <p className="mt-2 font-type text-sm text-smoke">{tab === 'daily' ? 'Be the first. Tonight’s case is waiting.' : 'Solve a case to get on the board.'}</p>
            <Link to="/cases" className="mt-5 inline-block font-type text-xs uppercase tracking-[0.25em] text-blood-bright hover:underline">Go to your cases →</Link>
          </div>
        )}

        {data && data.rows.length > 0 && (
          <ol className="mt-8 divide-y divide-ash overflow-hidden rounded-sm border border-ash bg-soot/80">
            {data.rows.map((r) => (
              <li key={r.rank} className={`flex items-center gap-4 px-4 py-3 sm:px-5 ${r.me ? 'bg-blood/20' : ''}`}>
                <span className={`w-8 text-right font-display text-2xl ${medal[r.rank - 1] || 'text-smoke'}`}>{r.rank}</span>
                {r.user ? (
                  <Link to={`/u/${r.user.username}`} className="flex min-w-0 flex-1 items-center gap-3 hover:text-blood-bright">
                    <Avatar avatar={r.user.avatar} className="h-11 w-9 shrink-0 rounded-sm border border-ash" />
                    <span className="min-w-0">
                      <span className="block truncate font-display text-lg leading-tight">{r.user.displayName}{r.me && <span className="ml-2 font-type text-[10px] uppercase tracking-widest text-blood-bright">you</span>}</span>
                      <span className="block truncate font-type text-[11px] text-smoke">@{r.user.username}{r.title ? ` · ${r.title}` : ''}</span>
                    </span>
                  </Link>
                ) : (
                  <span className="flex-1 font-type text-sm text-smoke">Unknown detective</span>
                )}
                {tab === 'daily' ? (
                  <>
                    <span className={`hidden font-type text-[10px] uppercase tracking-widest sm:inline ${r.correct ? 'text-emerald-400' : 'text-blood-bright'}`}>{r.correct ? 'Caught' : 'Wrong man'}</span>
                    <span className="hidden w-20 text-right font-type text-xs text-smoke sm:inline">{fmtTime(r.seconds)}</span>
                  </>
                ) : (
                  <span className="hidden font-type text-xs text-smoke sm:inline">{r.solved} solved</span>
                )}
                <span className="w-16 text-right font-display text-2xl text-paper">{r.score}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
