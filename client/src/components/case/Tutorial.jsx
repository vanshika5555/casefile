import { useState } from 'react';

const STEPS = [
  { t: 'Read the victim card', d: 'Who died, where, when and how. The time of death matters: some locks use it.' },
  { t: 'Search the rooms', d: 'Each room hides evidence. Searching more than you need costs a few points, so choose.' },
  { t: 'Crack the locks', d: 'Some exhibits are locked behind a mini-game. Each one has a hint for −25 if you get stuck.' },
  { t: 'Question the suspects', d: 'Type or speak. They lie. Pressure makes them crack, and what they let slip goes into your notebook.' },
  { t: 'Lay evidence on the table', d: 'In an interrogation, tap the folder button and show a clue. If it points at them, they are caught in a lie.' },
  { t: 'Name the killer', d: 'Pick the suspect, back it with up to 3 clues, then guess the weapon and motive for a bonus. One accusation only.' },
];
const KEY = 'cf-tutorial-done';

export default function Tutorial({ firstCase }) {
  const [step, setStep] = useState(() => {
    try {
      return firstCase && !localStorage.getItem(KEY) ? 0 : -1;
    } catch {
      return firstCase ? 0 : -1;
    }
  });
  if (step < 0) return null;
  const close = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* private mode */
    }
    setStep(-1);
  };
  const s = STEPS[step];
  return (
    <div className="fixed bottom-24 left-4 right-4 z-[70] mx-auto max-w-sm animate-[fadein_0.4s_ease] rounded-sm border border-brass/60 bg-[#14110b]/95 p-5 shadow-2xl backdrop-blur sm:left-6 sm:right-auto" role="dialog" aria-label="How to play">
      <div className="flex items-center justify-between font-type text-[10px] uppercase tracking-[0.3em] text-brass">
        <span>How to play · {step + 1} / {STEPS.length}</span>
        <button onClick={close} className="text-smoke hover:text-paper">Skip</button>
      </div>
      <div className="mt-2 font-display text-2xl">{s.t}</div>
      <p className="mt-1 font-type text-sm leading-relaxed text-paper-dim">{s.d}</p>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex gap-1">
          {STEPS.map((_, i) => (
            <span key={i} className={`h-1.5 w-5 rounded-full ${i <= step ? 'bg-brass' : 'bg-ash'}`} />
          ))}
        </div>
        <div className="flex gap-3 font-type text-xs uppercase tracking-[0.2em]">
          {step > 0 && <button onClick={() => setStep(step - 1)} className="text-smoke hover:text-paper">Back</button>}
          <button onClick={() => (step === STEPS.length - 1 ? close() : setStep(step + 1))} className="text-brass hover:text-paper">
            {step === STEPS.length - 1 ? 'Got it' : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  );
}
