import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../lib/api.js';
import { roomUrl, ROOM_NAMES } from '../lib/assets.js';
import AppHeader from '../components/AppHeader.jsx';
import Portrait from '../components/case/Portrait.jsx';
import { Loading } from '../components/auth/RequireAuth.jsx';
import Composure from '../components/case/Composure.jsx';
import Notebook from '../components/case/Notebook.jsx';
import ClueCard from '../components/case/ClueCard.jsx';
import SearchModal from '../components/case/SearchModal.jsx';
import AccuseModal from '../components/case/AccuseModal.jsx';
import LockedCard from '../components/puzzles/LockedCard.jsx';
import PuzzleModal from '../components/puzzles/PuzzleModal.jsx';
import Hunches from '../components/case/Hunches.jsx';
import Tutorial from '../components/case/Tutorial.jsx';
import StringBoard from '../components/case/StringBoard.jsx';
import AmbienceToggle from '../components/AmbienceToggle.jsx';
import Haunting from '../components/case/Haunting.jsx';
import { DIFFS } from '../components/case/DifficultyPicker.jsx';
import { canSpeak, speak, stopSpeaking } from '../lib/voice.js';
import useSquadRoom from '../components/squad/useSquadRoom.js';
import SquadBar from '../components/squad/SquadBar.jsx';
import VotePanel, { majorityOf } from '../components/squad/VotePanel.jsx';

const ROOM_TEXT = { study: 'the study', hallway: 'the hallway', kitchen: 'the kitchen', library: 'the library', garden: 'the garden', cellar: 'the cellar' };
function feedText(e) {
  switch (e.type) {
    case 'search': return `${e.by} searched ${ROOM_TEXT[e.roomId] || e.roomId}`;
    case 'unlock': return `${e.by} ${e.via === 'skipped' ? 'forced open' : 'cracked'} exhibit ${e.clueId?.toUpperCase()}`;
    case 'hint': return `${e.by} played a hunch`;
    case 'ask': return `${e.by} is questioning ${e.suspect}`;
    case 'vote': return `${e.by} cast a vote`;
    case 'join': return `${e.by} joined the squad`;
    case 'leave': return `${e.by} left the squad`;
    default: return null;
  }
}
import { useAuth } from '../context/AuthContext.jsx';

function ReadAloud({ text }) {
  const [on, setOn] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  const toggle = () => {
    if (on) {
      stopSpeaking();
      return setOn(false);
    }
    setOn(true);
    speak(text, { narrator: true, force: true });
    const poll = setInterval(() => {
      if (!window.speechSynthesis.speaking) {
        clearInterval(poll);
        setOn(false);
      }
    }, 500);
  };
  return (
    <button onClick={toggle} className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke hover:text-paper">
      {on ? '■ Stop' : '▶ Read it to me'}
    </button>
  );
}

function SectionLabel({ n, children }) {
  return (
    <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">
      {n} / {children}
    </div>
  );
}

function SuspectCard({ s, caseId, closed }) {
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
            {closed ? (q?.asked > 0 ? 'Read transcript' : 'Not questioned') : q?.asked > 0 ? `Continue · ${q.questionsLeft} left` : 'Interrogate'}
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
  const [search, setSearch] = useState(null); // { roomId, clues, firstTime }
  const [searchError, setSearchError] = useState('');
  const [accusing, setAccusing] = useState(false);
  const [puzzle, setPuzzle] = useState(null); // locked clue being solved
  const [accuseBusy, setAccuseBusy] = useState(false);
  const [accuseError, setAccuseError] = useState('');
  const navigate = useNavigate();
  const { refreshUser, user: me } = useAuth();
  const [feed, setFeed] = useState([]);
  const [boardView, setBoardView] = useState('cards');

  const searchRoom = useCallback(
    async (roomId) => {
      setSearchError('');
      try {
        const d = await api(`/cases/${id}/rooms/${roomId}/search`, { method: 'POST' });
        setSearch(d);
        setC((prev) => ({
          ...prev,
          rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, searched: true } : r)),
          clues: [...prev.clues.filter((x) => x.roomId !== roomId), ...d.clues],
        }));
      } catch (err) {
        setSearchError(err.message);
      }
    },
    [id]
  );

  const onUnlocked = useCallback((clue) => {
    setC((prev) => ({ ...prev, clues: prev.clues.map((x) => (x.id === clue.id ? clue : x)) }));
    setSearch((prev) => (prev ? { ...prev, clues: prev.clues.map((x) => (x.id === clue.id ? clue : x)) } : prev));
  }, []);

  const togglePin = useCallback(
    (clueId) => {
      setC((prev) => {
        const pinned = prev.pinned.includes(clueId) ? prev.pinned.filter((x) => x !== clueId) : [...prev.pinned, clueId];
        api(`/cases/${id}/board`, { method: 'PUT', body: { pinned } }).catch(() => {});
        return { ...prev, pinned };
      });
    },
    [id]
  );

  const accuse = async (body) => {
    setAccuseBusy(true);
    setAccuseError('');
    try {
      const r = await api(`/cases/${id}/accuse`, { method: 'POST', body });
      refreshUser();
      navigate(`/case/${id}/reveal`, { state: { newAchievements: r.newAchievements || [] } });
    } catch (err) {
      setAccuseError(err.message);
      setAccuseBusy(false);
    }
  };

  useEffect(() => {
    setC(null);
    api(`/cases/${id}`)
      .then((d) => setC(d.case))
      .catch((err) => setError(err.message));
  }, [id]);

  // squad mode: someone else changed the case → pull the fresh state
  const reloadTimer = useRef(null);
  const online = useSquadRoom(c?.squad || c?.squadCode ? id : null, (e) => {
    if (e.type === 'closed') return navigate(`/case/${id}/reveal`);
    if (e.by === me?.username) return;
    if (e.type === 'vote') setC((prev) => (prev ? { ...prev, votes: e.votes } : prev));
    else {
      clearTimeout(reloadTimer.current);
      reloadTimer.current = setTimeout(() => api(`/cases/${id}`).then((d) => setC(d.case)).catch(() => {}), 250);
    }
    const text = feedText(e);
    if (text) {
      const key = `${e.at}-${Math.random()}`;
      setFeed((f) => [...f.slice(-3), { key, text }]);
      setTimeout(() => setFeed((f) => f.filter((x) => x.key !== key)), 4000);
    }
  });

  const leaveSquad = async () => {
    await api(`/cases/${id}/squad/leave`, { method: 'POST' }).catch(() => {});
    navigate('/cases');
  };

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
  const closed = c.status !== 'open';
  const unlockedClues = c.clues.filter((x) => !x.locked);
  const lockedClues = c.clues.filter((x) => x.locked);
  const evidence = [...unlockedClues].sort((a, b) => c.pinned.includes(b.id) - c.pinned.includes(a.id));

  return (
    <main className="relative min-h-dvh overflow-hidden pb-24">
      <div className="lamp flicker pointer-events-none absolute inset-x-0 -top-10 h-[70vh]" />
      <div className="vignette pointer-events-none fixed inset-0" />
      <AppHeader />

      {/* header */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-14 sm:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className="stamp jitter">{c.daily ? `Daily · ${c.daily}` : `Case #${c.number}`}</span>
          <span className={`rounded-sm border px-2 py-0.5 font-type text-[10px] uppercase tracking-[0.25em] ${DIFFS[c.difficulty || 'normal'].cls}`}>{DIFFS[c.difficulty || 'normal'].label}</span>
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
        {c.theme && <p className="mt-2 font-type text-xs text-brass">Your scene: “{c.theme}”</p>}
        <SquadBar c={c} setC={setC} online={online} onLeave={leaveSquad} />
      </section>

      {closed && (
        <section className="relative z-10 mx-auto mt-8 max-w-6xl px-6 sm:px-10">
          <Link
            to={`/case/${c.id}/reveal`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-blood-bright/60 bg-blood/15 px-5 py-4 transition hover:bg-blood/25"
          >
            <span className="font-display text-2xl">{c.status === 'solved' ? 'Case closed. You caught the killer.' : 'Case closed. The killer walked free.'}</span>
            <span className="font-type text-xs uppercase tracking-[0.25em] text-blood-bright">Read the truth file →</span>
          </Link>
        </section>
      )}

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
            <div className="flex items-center justify-between gap-4">
              <SectionLabel n="02">Briefing</SectionLabel>
              {canSpeak && <ReadAloud text={c.briefing} />}
            </div>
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
            <SuspectCard key={s.id} s={s} caseId={c.id} closed={c.status !== 'open'} />
          ))}
        </div>
      </section>

      {/* notebook */}
      <section className="relative z-10 mx-auto mt-16 max-w-6xl px-6 sm:px-10">
        <SectionLabel n="05">Evidence board</SectionLabel>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="font-type text-sm text-smoke">Pin the exhibits you believe in, or tie them to a suspect with red string. Both pre-select evidence when you accuse.</p>
          <div className="flex rounded-sm border border-ash p-0.5 font-type text-[11px] uppercase tracking-[0.2em]">
            {[
              ['cards', 'Cards'],
              ['string', 'Red string'],
            ].map(([k, label]) => (
              <button key={k} onClick={() => setBoardView(k)} className={`rounded-sm px-3 py-1.5 ${boardView === k ? 'bg-blood text-paper' : 'text-smoke hover:text-paper'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
          {boardView === 'string' ? (
            evidence.length === 0 ? (
              <div className="cork rounded-sm border border-ash p-10 text-center font-type text-sm text-paper-dim">Open some evidence first: search the rooms and crack the locks.</div>
            ) : (
              <StringBoard
                c={c}
                clues={evidence}
                closed={closed}
                onLinks={(links) => {
                  setC((prev) => ({ ...prev, links }));
                  api(`/cases/${id}/links`, { method: 'PUT', body: { links } }).catch(() => {});
                }}
              />
            )
          ) : (
          <div className="cork min-h-[220px] rounded-sm border border-ash p-5">
            {c.clues.length === 0 ? (
              <p className="py-14 text-center font-type text-sm text-paper-dim">No evidence yet. Search the rooms below.</p>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2">
                {evidence.map((cl) => (
                  <ClueCard key={cl.id} clue={cl} pinned={c.pinned.includes(cl.id)} onPin={closed ? undefined : togglePin} />
                ))}
                {lockedClues.map((cl) => (
                  <LockedCard key={cl.id} clue={cl} onSolve={closed ? undefined : setPuzzle} />
                ))}
              </div>
            )}
          </div>
          )}
          <div className="space-y-6">
            {c.squad && <VotePanel c={c} setC={setC} />}
            <Hunches c={c} setC={setC} closed={closed} />
            <Notebook notes={c.notes} suspects={c.suspects} title="Notebook" empty="Empty. Everything a suspect lets slip is written here automatically." />
          </div>
        </div>
      </section>

      {/* rooms */}
      <section className="relative z-10 mx-auto mt-16 max-w-6xl px-6 sm:px-10">
        <SectionLabel n="06">Rooms to search</SectionLabel>
        <p className="mt-2 font-type text-sm text-smoke">{c.clueCount} pieces of evidence are hidden in this house.</p>
        {searchError && <p className="mt-2 font-type text-sm text-blood-bright">{searchError}</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.rooms.map((r) => (
            <button
              key={r.id}
              onClick={() => (r.searched || !closed) && searchRoom(r.id)}
              disabled={closed && !r.searched}
              className="group relative overflow-hidden rounded-sm border border-ash text-left transition hover:border-blood-bright/60 disabled:cursor-not-allowed"
            >
              <img src={roomUrl(r.id)} alt={ROOM_NAMES[r.id]} loading="lazy" className={`aspect-video w-full object-cover transition duration-700 group-hover:scale-105 ${r.searched ? 'brightness-50' : 'brightness-75 group-hover:brightness-100'}`} />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-ink to-transparent p-4">
                <div>
                  <div className="font-display text-xl">{ROOM_NAMES[r.id]}</div>
                  <div className="font-type text-[10px] uppercase tracking-[0.25em] text-smoke">
                    {r.searched ? `Searched · ${r.clueCount} found` : closed ? 'Never searched' : 'Search the room'}
                  </div>
                </div>
                {!r.searched && !closed && <span className="rounded-sm border border-blood-bright px-2 py-1 font-type text-[10px] uppercase tracking-widest text-blood-bright">Search</span>}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* truth file */}
      {!closed && <section className="relative z-10 mx-auto mt-16 max-w-6xl px-6 sm:px-10">
        <div className="relative overflow-hidden rounded-sm border border-blood-bright/50 bg-[repeating-linear-gradient(135deg,#0e0d0c_0_14px,#120b0b_14px_28px)] p-8 text-center">
          <div className="stamp mx-auto w-fit">Truth file · sealed</div>
          <p className="mt-5 font-display text-2xl text-paper-dim">Who did it, how, and why is written here.</p>
          <p className="mt-1 font-type text-sm text-smoke">It never leaves the server. Not even your browser has seen it. Earn it.</p>
        </div>
      </section>}

      {!closed && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ash bg-ink/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3 sm:px-10">
            <span className="hidden font-type text-xs uppercase tracking-[0.25em] text-smoke sm:inline">
              {unlockedClues.length} of {c.clueCount} exhibits{lockedClues.length ? ` · ${lockedClues.length} locked` : ''} · {c.notes?.length || 0} notes
            </span>
            {!c.isHost ? (
              <span className="ml-auto font-type text-[11px] uppercase tracking-[0.25em] text-smoke">Vote on the board. The host names the killer.</span>
            ) : (
            <button
              onClick={() => setAccusing(true)}
              disabled={!unlockedClues.length}
              title={unlockedClues.length ? '' : 'Find (or unlock) at least one clue first'}
              className="ml-auto rounded-sm border border-blood-bright bg-blood px-6 py-3 font-type text-xs uppercase tracking-[0.3em] text-paper shadow-[0_0_30px_rgba(196,20,31,0.35)] hover:bg-blood-bright disabled:opacity-40"
            >
              Name the killer
            </button>
            )}
          </div>
        </div>
      )}

      {search && !puzzle && (
        <SearchModal key={search.roomId} roomId={search.roomId} clues={search.clues} firstTime={search.firstTime} onClose={() => setSearch(null)} onSolve={setPuzzle} />
      )}
      {puzzle && <PuzzleModal caseId={c.id} clue={puzzle} onUnlocked={onUnlocked} onClose={() => setPuzzle(null)} />}
      <AmbienceToggle weather={c.setting?.weather} />
      <Haunting c={c} />
      {!closed && <Tutorial firstCase={(me?.stats?.casesPlayed || 0) <= 1} />}
      {feed.length > 0 && (
        <div className="pointer-events-none fixed right-4 top-20 z-[60] flex flex-col items-end gap-2" aria-live="polite">
          {feed.map((f) => (
            <div key={f.key} className="animate-[fadein_0.4s_ease] rounded-sm border border-ash bg-ink/95 px-4 py-2 font-type text-xs text-paper shadow-xl">
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-400" />{f.text}
            </div>
          ))}
        </div>
      )}
      {accusing && <AccuseModal c={{ ...c, majority: majorityOf(c.votes) }} busy={accuseBusy} error={accuseError} onCancel={() => setAccusing(false)} onAccuse={accuse} />}
    </main>
  );
}
