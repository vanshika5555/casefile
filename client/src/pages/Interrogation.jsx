import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../lib/api.js';
import AppHeader from '../components/AppHeader.jsx';
import Portrait from '../components/case/Portrait.jsx';
import Composure from '../components/case/Composure.jsx';
import Notebook from '../components/case/Notebook.jsx';
import { Loading } from '../components/auth/RequireAuth.jsx';
import { canListen, canSpeak, listen, speak, stopSpeaking, useVoicesOn } from '../lib/voice.js';
import { tone } from '../lib/sfx.js';
import { setHeartbeat } from '../lib/ambience.js';
import AmbienceToggle from '../components/AmbienceToggle.jsx';
import Haunting from '../components/case/Haunting.jsx';
import useSquadRoom from '../components/squad/useSquadRoom.js';
import { useAuth } from '../context/AuthContext.jsx';

/** *actions* in italics, speech as-is */
function Speech({ text }) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return parts.map((p, i) =>
    p.startsWith('*') && p.endsWith('*') ? (
      <em key={i} className="text-smoke">
        {p.slice(1, -1)}
      </em>
    ) : (
      <span key={i}>{p}</span>
    )
  );
}

/** reveals the newest answer letter by letter */
function Typed({ text, onTick }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(text.length);
    setN(0);
    const id = setInterval(() => {
      setN((x) => {
        if (x >= text.length) {
          clearInterval(id);
          return x;
        }
        return x + 2;
      });
    }, 22);
    return () => clearInterval(id);
  }, [text]);
  useEffect(() => onTick?.(), [n, onTick]);
  return <Speech text={text.slice(0, n)} />;
}

const portraitFx = {
  calm: '',
  nervous: 'jitter',
  rattled: 'jitter shadow-[0_0_60px_rgba(196,20,31,0.35)]',
  breaking: 'jitter shadow-[0_0_90px_rgba(196,20,31,0.6)]',
};

export default function Interrogation() {
  const { id, sid } = useParams();
  const [c, setC] = useState(null);
  const [it, setIt] = useState(null);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [showing, setShowing] = useState(false);
  const [caught, setCaught] = useState(false);
  const [askError, setAskError] = useState('');
  const [fresh, setFresh] = useState(-1); // index of the message to type out
  const [toast, setToast] = useState(null);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const recRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [voicesOn, setVoicesOn] = useVoicesOn();
  // heartbeat follows the suspect's stress while they're in the room
  useEffect(() => {
    if (it) setHeartbeat(true, it.stress ?? 0);
  }, [it?.stress]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => setHeartbeat(false), []);
  const { user: me } = useAuth();

  // squad: a teammate asked this suspect something → show it live
  useSquadRoom(c?.squad ? id : null, (e) => {
    if (e.type !== 'ask' || e.suspectId !== sid || e.by === me?.username) return;
    api(`/cases/${id}/suspects/${sid}`).then((d) => {
      setIt(d.interrogation);
      setFresh(d.interrogation.messages.length - 1);
    }).catch(() => {});
  });

  useEffect(() => () => {
    stopSpeaking();
    recRef.current?.abort?.();
  }, [sid]);

  useEffect(() => {
    setC(null);
    setIt(null);
    setFresh(-1);
    Promise.all([api(`/cases/${id}`), api(`/cases/${id}/suspects/${sid}`)])
      .then(([a, b]) => {
        setC(a.case);
        setIt(b.interrogation);
      })
      .catch((err) => setError(err.message));
  }, [id, sid]);

  const scrollDown = useMemo(
    () => () => {
      const el = logRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    },
    []
  );
  useEffect(scrollDown, [it?.messages.length, asking, scrollDown]);

  if (error)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <div className="stamp">No one here</div>
        <p className="font-display text-3xl">{error}</p>
        <Link to={`/case/${id}`} className="font-type text-xs uppercase tracking-[0.3em] text-blood-bright">Back to the case</Link>
      </main>
    );
  if (!c || !it) return <Loading label="Bringing them in…" />;

  const s = c.suspects.find((x) => x.id === sid);
  const first = s.name.split(' ').slice(-1)[0];
  const victimFirst = c.victim.name.split(' ')[0];
  const out = it.questionsLeft <= 0 || c.status !== 'open';

  const suggestions = [
    `Where were you at ${c.victim.timeFound}?`,
    `What was ${victimFirst} to you, really?`,
    `Who in this house wanted ${victimFirst} dead?`,
    'What did you see tonight that you haven\'t told anyone?',
    'Your story doesn\'t add up. Try again.',
  ];

  const send = async (text, evidenceId = null) => {
    const q = (text ?? question).trim();
    if ((!q && !evidenceId) || asking || out) return;
    const shown = evidenceId ? c.clues.find((x) => x.id === evidenceId) : null;
    setShowing(false);
    setAsking(true);
    setAskError('');
    setQuestion('');
    // optimistic: show the question immediately
    setIt((prev) => ({ ...prev, messages: [...prev.messages, { role: 'detective', text: shown ? `*lays “${shown.title}” on the table* ${q || 'Explain this.'}` : q, evidence: evidenceId }] }));
    try {
      const { interrogation } = await api(`/cases/${id}/suspects/${sid}/ask`, { method: 'POST', body: evidenceId ? { question: q, evidenceId } : { question: q } });
      if (interrogation.caught) {
        setCaught(true);
        tone(110, 500, { type: 'sawtooth', vol: 0.12 });
        setTimeout(() => setCaught(false), 2400);
      }
      setIt(interrogation);
      setFresh(interrogation.messages.length - 1);
      const sp = c.suspects.find((x) => x.id === sid);
      speak(interrogation.messages.at(-1)?.text || '', { gender: sp?.gender, age: sp?.age, seed: sp?.id + c.id, mood: interrogation.mood });
      if (interrogation.newNotes?.length) {
        setC((prev) => ({ ...prev, notes: [...(prev.notes || []), ...interrogation.newNotes] }));
        setToast(interrogation.newNotes[0]);
        setTimeout(() => setToast(null), 4500);
      }
    } catch (err) {
      setIt((prev) => ({ ...prev, messages: prev.messages.slice(0, -1) }));
      setQuestion(q);
      setAskError(err.message);
    } finally {
      setAsking(false);
      inputRef.current?.focus();
    }
  };

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="flicker pointer-events-none absolute left-1/2 top-0 h-[70vh] w-[90vw] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(200,215,190,0.10),transparent_65%)]" />
      <div className="vignette pointer-events-none fixed inset-0" />
      <AppHeader />

      <div className="relative z-10 mx-auto grid max-w-6xl gap-8 px-6 py-8 sm:px-10 lg:grid-cols-[340px_1fr]">
        {/* suspect */}
        <aside className="space-y-5">
          <Link to={`/case/${id}`} className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke hover:text-paper">
            ← Case #{c.number} · {c.title}
          </Link>
          <div className="flex gap-4 lg:block">
            <div className={`w-28 shrink-0 overflow-hidden rounded-sm border border-ash transition-shadow duration-700 lg:w-full ${portraitFx[it.mood]}`}>
              <Portrait id={s.portraitId} name={s.name} gender={s.gender} className="aspect-[4/5] w-full" />
            </div>
            <div className="min-w-0 flex-1 lg:mt-4">
              <h1 className="font-display text-3xl leading-tight lg:text-4xl">{s.name}</h1>
              <div className="font-type text-[11px] uppercase tracking-widest text-smoke">
                {s.occupation} · {s.age}
              </div>
              <p className="mt-2 font-type text-xs text-paper-dim">{s.relation}</p>
              <div className="mt-4">
                <Composure stress={it.stress} mood={it.mood} />
              </div>
            </div>
          </div>
          <p className="font-type text-xs text-smoke">
            <span className="uppercase tracking-widest text-paper-dim">Claims · </span>
            {s.alibi}
          </p>

          {/* other suspects */}
          <div>
            <div className="font-type text-[10px] uppercase tracking-[0.3em] text-smoke">Bring in someone else</div>
            <div className="mt-2 flex gap-2">
              {c.suspects
                .filter((x) => x.id !== sid)
                .map((x) => (
                  <Link key={x.id} to={`/case/${id}/suspect/${x.id}`} title={x.name} className="w-14 overflow-hidden rounded-sm border border-ash opacity-70 transition hover:border-blood-bright hover:opacity-100">
                    <Portrait id={x.portraitId} name={x.name} gender={x.gender} className="aspect-[4/5] w-full" />
                  </Link>
                ))}
            </div>
          </div>

          <div className="hidden lg:block">
            <Notebook notes={c.notes} suspects={c.suspects} />
          </div>
        </aside>

        {/* transcript */}
        <section className="flex min-h-[70dvh] flex-col rounded-sm border border-ash bg-soot/90 shadow-2xl">
          <header className="flex items-center justify-between border-b border-ash px-5 py-3 font-type text-[10px] uppercase tracking-[0.3em] text-smoke">
            <span>Interrogation · transcript</span>
            <span className="flex items-center gap-4">
              {canSpeak && (
                <button onClick={() => setVoicesOn(!voicesOn)} className={`tracking-[0.2em] hover:text-paper ${voicesOn ? 'text-paper-dim' : 'text-smoke/60 line-through'}`} aria-pressed={voicesOn}>
                  Voices {voicesOn ? 'on' : 'off'}
                </button>
              )}
              <span className={it.questionsLeft <= 3 ? 'text-blood-bright' : ''}>{it.questionsLeft} questions left</span>
            </span>
          </header>

          <div ref={logRef} className="flex-1 space-y-5 overflow-y-auto px-5 py-6" style={{ maxHeight: '62dvh' }}>
            {it.messages.map((m, i) =>
              m.role === 'detective' ? (
                <div key={i} className="ml-auto max-w-[85%] text-right">
                  <div className="font-type text-[10px] uppercase tracking-[0.3em] text-blood-bright">{m.by && m.by !== me?.username ? m.by : 'You'}</div>
                  {m.evidence && (
                    <div className="mt-1 inline-flex items-center gap-2 rounded-sm border border-brass/60 bg-[#d9ccb2] px-2.5 py-1 font-type text-[11px] text-ink">
                      <span className="text-ink/60">EXHIBIT {m.evidence.toUpperCase()}</span>
                      {c.clues.find((x) => x.id === m.evidence)?.title}
                    </div>
                  )}
                  <p className="mt-1 inline-block rounded-sm bg-ash/70 px-3 py-2 text-left font-type text-sm text-paper">{m.text}</p>
                </div>
              ) : (
                <div key={i} className="max-w-[90%]">
                  <div className="flex items-center gap-2 font-type text-[10px] uppercase tracking-[0.3em] text-smoke">
                    {first}
                    {canSpeak && (
                      <button
                        onClick={() => speak(m.text, { gender: s.gender, age: s.age, seed: s.id + c.id, mood: m.mood || it.mood, force: true })}
                        className="text-smoke/70 hover:text-paper"
                        aria-label="Hear this line"
                        title="Hear this line"
                      >
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16 9a4 4 0 0 1 0 6" /></svg>
                      </button>
                    )}
                  </div>
                  <p className="mt-1 font-display text-lg leading-relaxed text-paper sm:text-xl">
                    {i === fresh ? <Typed text={m.text} onTick={scrollDown} /> : <Speech text={m.text} />}
                  </p>
                </div>
              )
            )}
            {asking && (
              <p className="font-type text-sm italic text-smoke">
                {first} considers the question<span className="caret" />
              </p>
            )}
          </div>

          <div className="border-t border-ash p-4">
            {it.messages.length <= 2 && !out && (
              <div className="mb-3 flex flex-wrap gap-2">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    onClick={() => send(q)}
                    disabled={asking}
                    className="rounded-full border border-ash px-3 py-1.5 font-type text-[11px] text-paper-dim transition hover:border-blood-bright hover:text-paper disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            {askError && <p className="mb-2 font-type text-xs text-blood-bright">{askError}</p>}
            {out ? (
              <p className="py-2 text-center font-type text-sm text-smoke">
                {c.status !== 'open' ? <Link to={`/case/${id}/reveal`} className="text-blood-bright hover:underline">This case is closed. Read the truth file →</Link> : `${first} has stopped talking. Question someone else.`}
              </p>
            ) : (
              <>
              {showing && (
                <div className="mb-3 animate-[fadein_0.3s_ease] rounded-sm border border-brass/50 bg-[#14110b] p-3">
                  <div className="flex items-center justify-between font-type text-[10px] uppercase tracking-[0.3em] text-brass">
                    <span>Lay evidence on the table</span>
                    <span className="normal-case tracking-normal text-smoke">Type a question first if you like · costs 1 question</span>
                  </div>
                  {c.clues.filter((x) => !x.locked).length === 0 ? (
                    <p className="mt-2 font-type text-xs text-smoke">You have no open evidence yet. Search the rooms and crack the locks first.</p>
                  ) : (
                    <div className="mt-2 flex max-h-44 flex-wrap gap-2 overflow-y-auto">
                      {c.clues.filter((x) => !x.locked).map((x) => (
                        <button key={x.id} type="button" onClick={() => send(question, x.id)} className="rounded-sm bg-[#d9ccb2] px-3 py-2 text-left text-ink shadow transition hover:-translate-y-0.5 hover:shadow-lg">
                          <span className="block font-type text-[9px] uppercase tracking-[0.25em] text-ink/60">Exhibit {x.id.toUpperCase()}</span>
                          <span className="font-display text-base leading-tight">{x.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
                className="flex gap-2"
              >
                <button
                  type="button"
                  onClick={() => setShowing((v) => !v)}
                  disabled={asking}
                  aria-label="Show evidence"
                  title="Lay evidence on the table"
                  className={`flex w-12 shrink-0 items-center justify-center rounded-sm border transition disabled:opacity-40 ${showing ? 'border-brass bg-brass/20 text-paper' : 'border-ash text-smoke hover:border-brass hover:text-paper'}`}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>
                </button>
                {canListen && (
                  <button
                    type="button"
                    onClick={() => {
                      if (listening) return recRef.current?.stop();
                      setAskError('');
                      setListening(true);
                      recRef.current = listen({
                        onText: (t) => setQuestion(t),
                        onFinal: (t) => send(t),
                        onEnd: () => setListening(false),
                      });
                    }}
                    disabled={asking}
                    aria-label={listening ? 'Stop listening' : 'Ask out loud'}
                    title={listening ? 'Stop listening' : 'Ask out loud'}
                    className={`flex w-12 shrink-0 items-center justify-center rounded-sm border transition disabled:opacity-40 ${listening ? 'animate-pulse border-blood-bright bg-blood text-paper' : 'border-ash text-smoke hover:border-blood-bright hover:text-paper'}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                  </button>
                )}
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={question}
                  maxLength={400}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder={listening ? 'Listening…' : `Ask ${first} something…`}
                  className="min-h-[46px] flex-1 resize-none rounded-sm border border-ash bg-ink/80 px-3.5 py-3 font-type text-sm text-paper outline-none placeholder:text-smoke/60 focus:border-blood-bright"
                />
                <button
                  disabled={asking || !question.trim()}
                  className="rounded-sm border border-blood-bright bg-blood px-5 font-type text-xs uppercase tracking-[0.25em] text-paper transition hover:bg-blood-bright disabled:opacity-50"
                >
                  Ask
                </button>
              </form>
              </>
            )}
          </div>
        </section>

        <div className="lg:hidden">
          <Notebook notes={c.notes} suspects={c.suspects} />
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 w-[min(92vw,460px)] -translate-x-1/2 animate-[fadein_0.5s_ease] rounded-sm border border-blood-bright bg-ink/95 p-4 shadow-2xl">
          <div className="font-type text-[10px] uppercase tracking-[0.3em] text-blood-bright">{toast.kind === 'admission' ? 'They cracked · added to notebook' : 'Added to notebook'}</div>
          <p className="mt-1 font-type text-sm text-paper">{toast.text}</p>
        </div>
      )}
      {caught && (
        <div className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center bg-blood/10">
          <div className="animate-[fadein_0.25s_ease] rotate-[-8deg] border-[6px] border-blood-bright bg-ink/85 px-8 py-4 font-type text-3xl uppercase tracking-[0.3em] text-blood-bright shadow-[0_0_80px_rgba(196,20,31,0.6)] sm:text-5xl">
            Caught in a lie
          </div>
        </div>
      )}
      <AmbienceToggle weather={c?.setting?.weather} />
      <Haunting c={c} />
    </main>
  );
}
