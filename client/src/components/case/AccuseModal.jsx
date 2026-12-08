import { useState } from 'react';
import Portrait from './Portrait.jsx';

export default function AccuseModal({ c, onCancel, onAccuse, busy, error }) {
  const [suspectId, setSuspectId] = useState(c.majority || null);
  const [evidence, setEvidence] = useState(() => c.pinned.slice(0, 3));
  const [step, setStep] = useState(1);
  const suspect = c.suspects.find((s) => s.id === suspectId);

  const toggle = (id) =>
    setEvidence((ev) => (ev.includes(id) ? ev.filter((x) => x !== id) : ev.length >= 3 ? ev : [...ev, id]));

  return (
    <div className="fixed inset-0 z-[78] overflow-y-auto bg-ink/95 backdrop-blur" role="dialog" aria-modal="true" aria-label="Accuse a suspect">
      <div className="mx-auto max-w-4xl px-5 py-10">
        <div className="flex items-center justify-between font-type text-xs uppercase tracking-[0.3em]">
          <span className="text-blood-bright">Accusation · step {step} of 3</span>
          <button onClick={onCancel} className="text-smoke hover:text-paper">Cancel ✕</button>
        </div>

        {step === 1 && (
          <>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl">Who killed {c.victim.name}?</h2>
            <div className={`mt-8 grid grid-cols-2 gap-4 ${c.suspects.length === 5 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`}>
              {c.suspects.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSuspectId(s.id)}
                  className={`overflow-hidden rounded-sm border-2 text-left transition ${suspectId === s.id ? 'border-blood-bright shadow-[0_0_40px_rgba(196,20,31,0.45)]' : 'border-ash hover:border-smoke'}`}
                >
                  <Portrait id={s.portraitId} name={s.name} gender={s.gender} className="aspect-[4/5] w-full" />
                  <div className="bg-soot p-3">
                    <div className="font-display text-lg leading-tight">{s.name}</div>
                    <div className="font-type text-[10px] uppercase tracking-widest text-smoke">{s.occupation}</div>
                  </div>
                </button>
              ))}
            </div>
            <button
              disabled={!suspectId}
              onClick={() => setStep(2)}
              className="mt-8 rounded-sm border border-blood-bright bg-blood px-7 py-3 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood-bright disabled:opacity-40"
            >
              Next · choose evidence
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl">Prove it.</h2>
            <p className="mt-2 font-type text-sm text-smoke">Choose up to 3 clues that point to {suspect.name}. Red herrings cost you points.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {c.clues.filter((cl) => !cl.locked).map((cl) => {
                const on = evidence.includes(cl.id);
                return (
                  <button
                    key={cl.id}
                    onClick={() => toggle(cl.id)}
                    className={`rounded-sm border p-4 text-left transition ${on ? 'border-blood-bright bg-blood/20' : 'border-ash bg-soot hover:border-smoke'}`}
                  >
                    <div className="flex items-center justify-between font-type text-[10px] uppercase tracking-[0.25em] text-smoke">
                      <span>Exhibit {cl.id.toUpperCase()}</span>
                      <span className={on ? 'text-blood-bright' : ''}>{on ? 'Selected' : c.pinned.includes(cl.id) ? 'Pinned' : ''}</span>
                    </div>
                    <div className="mt-1 font-display text-lg">{cl.title}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-8 flex gap-3">
              <button onClick={() => setStep(1)} className="px-4 font-type text-xs uppercase tracking-[0.25em] text-smoke hover:text-paper">← Back</button>
              <button
                disabled={!evidence.length}
                onClick={() => setStep(3)}
                className="rounded-sm border border-blood-bright bg-blood px-7 py-3 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood-bright disabled:opacity-40"
              >
                Next · {evidence.length}/3 chosen
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <div className="mt-6 grid items-center gap-10 sm:grid-cols-[260px_1fr]">
            <div className="rotate-[-2deg] bg-paper p-3 pb-5 shadow-2xl">
              <Portrait id={suspect.portraitId} name={suspect.name} gender={suspect.gender} className="aspect-[4/5] w-full" />
              <div className="mt-3 text-center font-type text-sm font-bold uppercase tracking-[0.15em] text-ink">{suspect.name}</div>
            </div>
            <div>
              <h2 className="font-display text-4xl leading-tight sm:text-5xl">
                You accuse <span className="text-blood-bright">{suspect.name}</span>.
              </h2>
              <ul className="mt-4 space-y-1 font-type text-sm text-paper-dim">
                {evidence.map((id) => (
                  <li key={id}>— {c.clues.find((x) => x.id === id)?.title}</li>
                ))}
              </ul>
              <p className="mt-6 font-type text-xs uppercase tracking-[0.25em] text-smoke">There is no going back. One accusation per case.</p>
              {error && <p className="mt-3 font-type text-sm text-blood-bright">{error}</p>}
              <div className="mt-6 flex gap-3">
                <button onClick={() => setStep(2)} disabled={busy} className="px-4 font-type text-xs uppercase tracking-[0.25em] text-smoke hover:text-paper">← Back</button>
                <button
                  onClick={() => onAccuse({ suspectId, evidence })}
                  disabled={busy}
                  className="rounded-sm border border-blood-bright bg-blood px-8 py-4 font-type text-sm uppercase tracking-[0.3em] text-paper shadow-[0_0_50px_rgba(196,20,31,0.45)] hover:bg-blood-bright disabled:opacity-60"
                >
                  {busy ? 'Sealing the verdict…' : 'Make the accusation'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
