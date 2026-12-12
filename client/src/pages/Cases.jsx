import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api.js';
import AppHeader from '../components/AppHeader.jsx';
import Portrait from '../components/case/Portrait.jsx';
import GeneratingOverlay from '../components/case/GeneratingOverlay.jsx';
import useOpenCase from '../components/case/useOpenCase.js';
import DifficultyPicker, { DIFFS } from '../components/case/DifficultyPicker.jsx';
import TonightCard from '../components/meta/TonightCard.jsx';
import JoinCode from '../components/squad/JoinCode.jsx';

const STATUS = {
  open: { label: 'Open', cls: 'border-brass text-brass' },
  solved: { label: 'Solved', cls: 'border-emerald-500 text-emerald-400' },
  failed: { label: 'Killer escaped', cls: 'border-blood-bright text-blood-bright' },
};

const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Cases() {
  const [cases, setCases] = useState(null);
  const [loadError, setLoadError] = useState('');
  const { openCase, generating, error } = useOpenCase();
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    api('/cases')
      .then((d) => setCases(d.cases))
      .catch((err) => setLoadError(err.message));
  }, []);

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="lamp flicker pointer-events-none absolute inset-x-0 -top-10 h-[60vh]" />
      <div className="vignette pointer-events-none fixed inset-0" />
      {generating && <GeneratingOverlay />}
      {picking && !generating && <DifficultyPicker onClose={() => setPicking(false)} onPick={(d, theme) => { setPicking(false); openCase(d, theme); }} />}
      <AppHeader />

      <section className="relative z-10 mx-auto max-w-6xl px-6 py-14 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">Your caseload</div>
            <h1 className="mt-2 font-display text-5xl sm:text-6xl">
              <span className="glitch" data-text="Case files">Case files</span>
            </h1>
          </div>
          <button
            onClick={() => setPicking(true)}
            disabled={generating}
            className="rounded-sm border border-blood-bright bg-blood px-7 py-3.5 font-type uppercase tracking-[0.25em] text-paper shadow-[0_0_40px_rgba(196,20,31,0.35)] transition hover:bg-blood-bright disabled:opacity-60"
          >
            Open a new case
          </button>
        </div>
        {error && <p className="mt-4 font-type text-sm text-blood-bright">{error}</p>}

        <div className="mt-10">
          <TonightCard />
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4">
          <div className="font-type text-xs uppercase tracking-[0.3em] text-smoke">Your private cases</div>
          <JoinCode />
        </div>
        {loadError && <p className="mt-4 font-type text-sm text-blood-bright">{loadError}</p>}

        {cases === null && !loadError && <p className="mt-6 font-type text-xs uppercase tracking-[0.35em] text-smoke flicker">Pulling the files…</p>}

        {cases?.length === 0 && (
          <div className="mt-6 rounded-sm border border-dashed border-ash p-10 text-center">
            <p className="font-display text-3xl text-paper-dim">The cabinet is empty.</p>
            <p className="mt-2 font-type text-sm text-smoke">Open your first case. Somebody is already dead in it.</p>
          </div>
        )}

        {cases?.length > 0 && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cases.map((c) => (
              <Link
                key={c.id}
                to={`/case/${c.id}`}
                className="group relative flex gap-4 rounded-sm border border-ash bg-soot p-4 transition hover:-translate-y-0.5 hover:border-blood-bright/60"
              >
                <Portrait id={c.victim.portraitId} name={c.victim.name} dead className="h-32 w-[104px] shrink-0 rounded-sm" />
                <div className="min-w-0">
                  <div className="font-type text-[10px] uppercase tracking-[0.3em] text-smoke">
                    {c.daily ? <span className="text-blood-bright">Daily · {c.daily}</span> : <>Case #{c.number}</>}
                  </div>
                  <h2 className="mt-1 font-display text-2xl leading-tight group-hover:text-blood-bright">{c.title}</h2>
                  <p className="mt-1 truncate font-type text-xs text-paper-dim">
                    {c.victim.name} · {c.setting?.era}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className={`rounded-sm border px-2 py-0.5 font-type text-[10px] uppercase tracking-[0.2em] ${STATUS[c.status].cls}`}>{STATUS[c.status].label}</span>
                    {c.squad && <span className="rounded-sm border border-emerald-500/60 px-2 py-0.5 font-type text-[10px] uppercase tracking-[0.2em] text-emerald-400">{c.host ? 'Squad · host' : 'Squad'}</span>}
                    {c.difficulty && c.difficulty !== 'normal' && <span className={`rounded-sm border px-2 py-0.5 font-type text-[10px] uppercase tracking-[0.2em] ${DIFFS[c.difficulty].cls}`}>{DIFFS[c.difficulty].label}</span>}
                    <span className="font-type text-[10px] text-smoke">{fmt(c.createdAt)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
