import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../lib/api.js';
import { roomUrl, ROOM_NAMES } from '../lib/assets.js';
import AppHeader from '../components/AppHeader.jsx';
import Portrait from '../components/case/Portrait.jsx';
import { Loading } from '../components/auth/RequireAuth.jsx';
import Composure from '../components/case/Composure.jsx';
import Notebook from '../components/case/Notebook.jsx';

function SectionLabel({ n, children }) {
  return (
    <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">
      {n} / {children}
    </div>
  );
}

function SuspectCard({ s, caseId }) {
  const q = s.interrogation;
  return (
    <article className="group flex flex-col rounded-sm border border-ash bg-soot shadow-2xl transition hover:border-blood-bright/50">
      <Portrait id={s.portraitId} name={s.name} gender={s.gender} className="aspect-[4/5] w-full rounded-t-sm" />
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-2xl leading-tight">{s.name}</h3>
        <div className="font-type text-[11px] uppercase tracking-widest text-smoke">
          {s.occupation} · {s.age}
        </div>
        <p className="mt-2 font-type text-xs text-paper-dim">{s.relation}</p>
        <blockquote className="mt-3 rounded-sm border-l-2 border-blood-bright bg-ash/50 p-3 font-type text-sm italic text-paper">“{s.opening}”</blockquote>
        <p className="mt-3 font-type text-xs text-smoke">
          <span className="uppercase tracking-widest text-paper-dim">Claims · </span>
          {s.alibi}
        </p>
        <div className="mt-auto space-y-3 pt-4">
          {q?.asked > 0 && <Composure stress={q.stress} mood={q.mood} compact />}
          <Link
            to={`/case/${caseId}/suspect/${s.id}`}
            className="block w-full rounded-sm border border-blood-bright/70 py-2.5 text-center font-type text-xs uppercase tracking-[0.25em] text-paper transition hover:bg-blood"
          >
            {q?.asked > 0 ? `Continue · ${q.questionsLeft} left` : 'Interrogate'}
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function CaseFile() {
  const { id } = useParams();
  const [c, setC] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setC(null);
    api(`/cases/${id}`)
      .then((d) => setC(d.case))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <div className="stamp">File missing</div>
        <p className="font-display text-3xl">{error}</p>
        <Link to="/cases" className="font-type text-xs uppercase tracking-[0.3em] text-blood-bright">Back to your cases</Link>
      </main>
    );
  if (!c) return <Loading label="Opening the file…" />;

  const v = c.victim;

  return (
    <main className="relative min-h-dvh overflow-hidden pb-24">
      <div className="lamp flicker pointer-events-none absolute inset-x-0 -top-10 h-[70vh]" />
      <div className="vignette pointer-events-none fixed inset-0" />
      <AppHeader />

      {/* header */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-14 sm:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className="stamp jitter">Case #{c.number}</span>
          {c.source === 'demo' && (
            <span className="rounded-sm border border-brass px-2 py-0.5 font-type text-[10px] uppercase tracking-[0.25em] text-brass">Demo case · add an AI key for unique cases</span>
          )}
        </div>
        <h1 className="mt-6 font-display text-5xl leading-[0.95] sm:text-7xl">
          <span className="glitch" data-text={c.title}>{c.title}</span>
        </h1>
        <p className="mt-4 max-w-2xl font-display text-xl italic text-blood-bright sm:text-2xl">{c.tagline}</p>
        <p className="mt-4 font-type text-xs uppercase tracking-[0.25em] text-smoke">
          {c.setting.name} · {c.setting.era} · {c.setting.occasion} · {c.setting.weather}
        </p>
      </section>

      {/* victim + briefing */}
      <section className="relative z-10 mx-auto mt-14 grid max-w-6xl gap-10 px-6 sm:px-10 lg:grid-cols-[300px_1fr]">
        <aside>
          <div className="relative rotate-[-2deg] bg-paper p-3 pb-5 shadow-[0_30px_60px_rgba(0,0,0,0.6)]">
            <Portrait id={v.portraitId} name={v.name} gender={v.gender} dead className="aspect-[4/5] w-full" />
            <div className="mt-3 text-center font-type text-sm font-bold uppercase tracking-[0.15em] text-ink">{v.name}</div>
            <div className="text-center font-type text-xs text-ink/60">
              {v.occupation} · {v.age}
            </div>
            <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-blood-bright shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
          </div>
        </aside>
        <div>
          <SectionLabel n="01">The victim</SectionLabel>
          <p className="mt-3 font-type text-paper-dim">{v.about}</p>
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              ['Found in', ROOM_NAMES[v.foundIn] || v.foundIn],
              ['Time found', v.timeFound],
              ['Cause of death', v.causeOfDeath],
            ].map(([k, val]) => (
              <div key={k} className="rounded-sm border border-ash bg-soot p-4">
                <dt className="font-type text-[10px] uppercase tracking-[0.3em] text-smoke">{k}</dt>
                <dd className="mt-1 font-type text-sm text-paper">{val}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-10">
            <SectionLabel n="02">Briefing</SectionLabel>
            <div className="mt-3 space-y-4 font-type leading-relaxed text-paper">
              {c.briefing.split(/\n+/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* scene */}
      <section className="relative z-10 mx-auto mt-16 max-w-6xl px-6 sm:px-10">
        <SectionLabel n="03">The scene</SectionLabel>
        <figure className="mt-4 overflow-hidden rounded-sm border border-ash">
          <img src={roomUrl(v.foundIn)} alt={ROOM_NAMES[v.foundIn]} className="aspect-[16/7] w-full object-cover" />
          <figcaption className="flex items-center justify-between bg-soot px-4 py-3 font-type text-xs uppercase tracking-[0.25em] text-smoke">
            <span>{ROOM_NAMES[v.foundIn]}</span>
            <span>Body found {v.timeFound}</span>
          </figcaption>
        </figure>
      </section>

      {/* suspects */}
      <section className="relative z-10 mx-auto mt-16 max-w-6xl px-6 sm:px-10">
        <SectionLabel n="04">The suspects</SectionLabel>
        <p className="mt-2 font-type text-sm text-smoke">One of them did it. All of them are lying about something.</p>
        <div className={`mt-6 grid gap-5 sm:grid-cols-2 ${c.suspects.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
          {c.suspects.map((s) => (
            <SuspectCard key={s.id} s={s} caseId={c.id} />
          ))}
        </div>
      </section>

      {/* notebook */}
      <section className="relative z-10 mx-auto mt-16 max-w-6xl px-6 sm:px-10">
        <SectionLabel n="05">Your notebook</SectionLabel>
        <div className="mt-4">
          <Notebook notes={c.notes} suspects={c.suspects} title="Statements and admissions" empty="Empty. Everything a suspect lets slip is written here automatically." />
        </div>
      </section>

      {/* rooms */}
      <section className="relative z-10 mx-auto mt-16 max-w-6xl px-6 sm:px-10">
        <SectionLabel n="06">Rooms to search</SectionLabel>
        <p className="mt-2 font-type text-sm text-smoke">{c.clueCount} pieces of evidence are hidden in this house.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.rooms.map((r) => (
            <div key={r.id} className="group relative overflow-hidden rounded-sm border border-ash">
              <img src={roomUrl(r.id)} alt={ROOM_NAMES[r.id]} loading="lazy" className="aspect-video w-full object-cover brightness-75 transition duration-700 group-hover:scale-105 group-hover:brightness-100" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-ink to-transparent p-4">
                <div>
                  <div className="font-display text-xl">{ROOM_NAMES[r.id]}</div>
                  <div className="font-type text-[10px] uppercase tracking-[0.25em] text-smoke">Search · Phase 4</div>
                </div>
                <span className="font-type text-xs text-blood-bright">{r.clueCount} ?</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* truth file */}
      <section className="relative z-10 mx-auto mt-16 max-w-6xl px-6 sm:px-10">
        <div className="relative overflow-hidden rounded-sm border border-blood-bright/50 bg-[repeating-linear-gradient(135deg,#0e0d0c_0_14px,#120b0b_14px_28px)] p-8 text-center">
          <div className="stamp mx-auto w-fit">Truth file · sealed</div>
          <p className="mt-5 font-display text-2xl text-paper-dim">Who did it, how, and why is written here.</p>
          <p className="mt-1 font-type text-sm text-smoke">It never leaves the server. Not even your browser has seen it. Earn it.</p>
        </div>
      </section>
    </main>
  );
}
