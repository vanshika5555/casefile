import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { api } from '../lib/api.js';
import AppHeader from '../components/AppHeader.jsx';
import Portrait from '../components/case/Portrait.jsx';
import ClueCard from '../components/case/ClueCard.jsx';
import GeneratingOverlay from '../components/case/GeneratingOverlay.jsx';
import useOpenCase from '../components/case/useOpenCase.js';
import DifficultyPicker, { DIFFS } from '../components/case/DifficultyPicker.jsx';
import { Loading } from '../components/auth/RequireAuth.jsx';
import { Badge } from '../components/meta/Badges.jsx';
import ShareButton from '../components/case/ShareButton.jsx';

function Verdict({ correct, accused, killer, onDone }) {
  // dramatic intro: the stamp slams, and if you were wrong the real killer flashes up
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const t = [setTimeout(() => setStage(1), 600), setTimeout(() => setStage(2), correct ? 2600 : 2400), setTimeout(onDone, correct ? 3600 : 4600)];
    return () => t.forEach(clearTimeout);
  }, [correct, onDone]);
  const face = !correct && stage >= 2 ? killer : accused;
  return (
    <div className="fixed inset-0 z-[85] flex flex-col items-center justify-center bg-ink px-6 text-center" onClick={onDone}>
      <div className={`relative w-56 transition-all duration-500 sm:w-72 ${!correct && stage >= 2 ? 'scale-110 shadow-[0_0_120px_rgba(196,20,31,0.7)]' : ''}`}>
        <Portrait id={face.portraitId} name={face.name} gender={face.gender} className="aspect-[4/5] w-full rounded-sm" />
        {stage >= 1 && (correct || stage < 2) && (
          <div
            className={`absolute left-1/2 top-1/2 -ml-24 -mt-8 w-48 animate-[slam_0.5s_cubic-bezier(.2,1.6,.4,1)_both] border-4 py-2 text-center font-type text-2xl uppercase tracking-[0.3em] ${correct ? 'border-blood-bright bg-ink/70 text-blood-bright' : 'border-paper-dim bg-ink/70 text-paper-dim'}`}
          >
            {correct ? 'Guilty' : 'Innocent'}
          </div>
        )}
      </div>
      <p className="mt-8 min-h-[3rem] font-display text-3xl sm:text-4xl">
        {stage < 1 ? '…' : correct ? 'Case closed.' : stage < 2 ? `${accused.name} didn't do it.` : <span className="text-blood-bright">It was {killer.name}.</span>}
      </p>
      <p className="mt-3 font-type text-[10px] uppercase tracking-[0.3em] text-smoke">tap to continue</p>
    </div>
  );
}

export default function Reveal() {
  const { id } = useParams();
  const [c, setC] = useState(null);
  const [error, setError] = useState('');
  const [intro, setIntro] = useState(true);
  const { openCase, generating, error: openError } = useOpenCase();
  const [picking, setPicking] = useState(false);
  const location = useLocation();
  const [unlocks] = useState(() => location.state?.newAchievements || []);
  const [rank, setRank] = useState(null);

  useEffect(() => {
    if (!c?.daily) return;
    api(`/leaderboard/daily?date=${c.daily}`)
      .then((d) => setRank(d.me?.rank ? { rank: d.me.rank, total: d.total } : null))
      .catch(() => {});
  }, [c?.daily]);

  useEffect(() => {
    api(`/cases/${id}`)
      .then((d) => setC(d.case))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <Navigate to="/cases" replace />;
  if (!c) return <Loading label="Unsealing the truth file…" />;
  if (!c.reveal) return <Navigate to={`/case/${id}`} replace />;

  const { accusation, truth } = c.reveal;
  const byId = (sid) => c.suspects.find((s) => s.id === sid);
  const killer = byId(truth.killerId);
  const accused = byId(accusation.suspectId);
  const secrets = Object.fromEntries(c.reveal.suspects.map((s) => [s.id, s]));
  const found = new Set(c.clues.filter((x) => !x.locked).map((x) => x.id));

  return (
    <main className="relative min-h-dvh overflow-hidden pb-24">
      {intro && <Verdict correct={accusation.correct} accused={accused} killer={killer} onDone={() => setIntro(false)} />}
      {generating && <GeneratingOverlay />}
      {picking && !generating && <DifficultyPicker onClose={() => setPicking(false)} onPick={(d, theme) => { setPicking(false); openCase(d, theme); }} />}
      <div className="lamp flicker pointer-events-none absolute inset-x-0 -top-10 h-[70vh]" />
      <div className="vignette pointer-events-none fixed inset-0" />
      <AppHeader />

      {/* verdict */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-12 sm:px-10">
        <Link to={`/case/${id}`} className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke hover:text-paper">
          ← Case #{c.number} · {c.title}
        </Link>
        <div className="mt-8 grid items-center gap-10 lg:grid-cols-[300px_1fr]">
          <div className="relative rotate-[-2deg] bg-paper p-3 pb-5 shadow-[0_30px_60px_rgba(0,0,0,0.6)]">
            <Portrait id={killer.portraitId} name={killer.name} gender={killer.gender} className="aspect-[4/5] w-full" />
            <div className="mt-3 text-center font-type text-sm font-bold uppercase tracking-[0.15em] text-ink">{killer.name}</div>
            <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -rotate-12 whitespace-nowrap border-4 border-blood-bright bg-ink/60 px-3 py-1 font-type text-lg uppercase tracking-[0.25em] text-blood-bright">The killer</div>
          </div>
          <div>
            <div className={`stamp w-fit ${accusation.correct ? '' : 'border-paper-dim text-paper-dim'}`}>{accusation.correct ? 'Solved' : 'The killer walked free'}</div>
            <h1 className="mt-6 font-display text-5xl leading-[0.95] sm:text-7xl">
              {accusation.correct ? (
                <>You caught <span className="italic text-blood-bright">{killer.name}</span>.</>
              ) : (
                <>You accused {accused.name}. <span className="italic text-blood-bright">It was {killer.name}.</span></>
              )}
            </h1>
            {rank && (
              <Link to="/leaderboard" className="mt-5 inline-flex items-center gap-3 rounded-sm border border-blood-bright/60 bg-blood/15 px-4 py-2 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood/25">
                Tonight’s rank <strong className="font-display text-xl normal-case tracking-normal text-blood-bright">#{rank.rank}</strong> of {rank.total} →
              </Link>
            )}
            <div className="mt-8 flex flex-wrap items-end gap-8">
              <div>
                <div className="font-type text-[10px] uppercase tracking-[0.3em] text-smoke">Score</div>
                <div className="font-display text-6xl text-blood-bright">{accusation.score}</div>
              </div>
              <ul className="space-y-1 font-type text-sm">
                {accusation.breakdown.map((b, i) => (
                  <li key={i} className="flex gap-3">
                    <span className={`w-14 text-right ${b.points < 0 ? 'text-blood-bright' : 'text-paper'}`}>{b.points > 0 ? `+${b.points}` : b.points}</span>
                    <span className="text-paper-dim">{b.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {unlocks.length > 0 && (
        <section className="relative z-10 mx-auto mt-14 max-w-6xl px-6 sm:px-10">
          <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">Achievement{unlocks.length > 1 ? 's' : ''} unlocked</div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {unlocks.map((a, i) => (
              <div key={a.id} className="animate-[fadein_0.7s_ease_both]" style={{ animationDelay: `${0.3 + i * 0.25}s` }}>
                <Badge a={a} unlockedAt={new Date()} size="lg" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* what happened */}
      <section className="relative z-10 mx-auto mt-20 max-w-6xl px-6 sm:px-10">
        <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">The truth file</div>
        <h2 className="mt-2 font-display text-4xl sm:text-5xl">What really happened</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ['Method', truth.method],
            ['Weapon', truth.weapon],
            ['Motive', truth.motive],
          ].map(([k, v]) => (
            <div key={k} className="rounded-sm border border-ash bg-soot p-5">
              <div className="font-type text-[10px] uppercase tracking-[0.3em] text-smoke">{k}</div>
              <p className="mt-2 font-type text-sm leading-relaxed text-paper">{v}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-2">
          <div>
            <h3 className="font-display text-3xl">The night, minute by minute</h3>
            <ol className="mt-5 border-l border-ash">
              {truth.timeline.map((t, i) => (
                <li key={i} className="relative pb-5 pl-6">
                  <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-blood-bright" />
                  <div className="font-type text-xs text-blood-bright">{t.time}</div>
                  <p className="font-type text-sm text-paper-dim">{t.event}</p>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="font-display text-3xl">How it could be solved</h3>
            <ol className="mt-5 space-y-3">
              {truth.solution.map((s, i) => (
                <li key={i} className="flex gap-4 rounded-sm border border-ash bg-soot p-4">
                  <span className="font-display text-2xl text-blood-bright">{i + 1}</span>
                  <p className="font-type text-sm text-paper">{s}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* secrets */}
      <section className="relative z-10 mx-auto mt-20 max-w-6xl px-6 sm:px-10">
        <h2 className="font-display text-4xl">Everyone was hiding something</h2>
        <div className={`mt-6 grid gap-5 sm:grid-cols-2 ${c.suspects.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
          {c.suspects.map((s) => (
            <article key={s.id} className={`overflow-hidden rounded-sm border bg-soot ${s.id === killer.id ? 'border-blood-bright shadow-[0_0_40px_rgba(196,20,31,0.35)]' : 'border-ash'}`}>
              <Portrait id={s.portraitId} name={s.name} gender={s.gender} className="aspect-[4/3] w-full" />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl">{s.name}</h3>
                  {s.id === killer.id && <span className="font-type text-[10px] uppercase tracking-widest text-blood-bright">Killer</span>}
                </div>
                <p className="mt-2 font-type text-xs text-smoke"><span className="text-paper-dim">Secret · </span>{secrets[s.id].secret}</p>
                <p className="mt-2 font-type text-xs text-smoke"><span className="text-paper-dim">Motive · </span>{secrets[s.id].motive}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* evidence */}
      <section className="relative z-10 mx-auto mt-20 max-w-6xl px-6 sm:px-10">
        <h2 className="font-display text-4xl">The evidence</h2>
        <p className="mt-2 font-type text-sm text-smoke">
          You found {found.size} of {c.reveal.clues.length}. Your cited exhibits are marked.
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {c.reveal.clues.map((cl) => (
            <div key={cl.id} className={found.has(cl.id) ? '' : 'opacity-60'}>
              <ClueCard
                clue={cl}
                tag={
                  <div className="flex flex-wrap gap-2 font-type text-[10px] uppercase tracking-widest">
                    {cl.redHerring ? (
                      <span className="rounded-sm bg-ink/80 px-2 py-0.5 text-brass">Red herring → {byId(cl.pointsTo)?.name || 'nobody'}</span>
                    ) : cl.pointsTo ? (
                      <span className="rounded-sm bg-blood px-2 py-0.5 text-paper">Points to {byId(cl.pointsTo)?.name}</span>
                    ) : (
                      <span className="rounded-sm bg-ink/70 px-2 py-0.5 text-paper-dim">Context</span>
                    )}
                    {accusation.evidence.includes(cl.id) && <span className="rounded-sm border border-ink px-2 py-0.5 text-ink">You cited this</span>}
                    {!found.has(cl.id) && <span className="rounded-sm border border-ink/50 px-2 py-0.5 text-ink/70">Missed</span>}
                    {cl.via === 'solved' && <span className="rounded-sm bg-[#3a2e18] px-2 py-0.5 text-brass">Puzzle cracked</span>}
                    {cl.via === 'skipped' && <span className="rounded-sm border border-ink/50 px-2 py-0.5 text-ink/70">Puzzle skipped</span>}
                  </div>
                }
              />
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto mt-20 flex max-w-6xl flex-wrap items-center gap-4 px-6 sm:px-10">
        <button
          onClick={() => setPicking(true)}
          disabled={generating}
          className="rounded-sm border border-blood-bright bg-blood px-8 py-4 font-type uppercase tracking-[0.25em] text-paper shadow-[0_0_40px_rgba(196,20,31,0.35)] hover:bg-blood-bright disabled:opacity-60"
        >
          Open another case
        </button>
        <ShareButton c={c} />
        <Link to="/cases" className="font-type text-xs uppercase tracking-[0.25em] text-smoke hover:text-paper">All my cases</Link>
        {openError && <p className="w-full font-type text-sm text-blood-bright">{openError}</p>}
      </section>
    </main>
  );
}
