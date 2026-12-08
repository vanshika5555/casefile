import { useState } from 'react';
import { api } from '../../lib/api.js';

export default function Hunches({ c, setC, closed }) {
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');

  const take = async () => {
    setBusy(true);
    setError('');
    try {
      const d = await api(`/cases/${c.id}/hint`, { method: 'POST' });
      setC((prev) => ({ ...prev, hints: [...prev.hints, d.hint], hintsLeft: d.hintsLeft }));
      setConfirm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (closed && !c.hints.length) return null;
  return (
    <div className="rounded-sm border border-brass/40 bg-[#14110b] p-5">
      <div className="flex items-center justify-between">
        <div className="font-type text-xs uppercase tracking-[0.3em] text-brass">Hunches</div>
        {!closed && <span className="font-type text-[11px] text-smoke">{c.hintsLeft} left</span>}
      </div>
      {c.hints.length > 0 && (
        <ol className="mt-3 space-y-2">
          {c.hints.map((h) => (
            <li key={h.level} className="flex animate-[fadein_0.6s_ease] gap-3 font-display text-lg italic leading-snug text-paper">
              <span className="mt-1 font-type text-[10px] not-italic text-brass">{h.level}.</span>
              {h.text}
            </li>
          ))}
        </ol>
      )}
      {!closed && c.hintsLeft > 0 && (
        <div className="mt-4">
          {confirm ? (
            <div className="flex flex-wrap items-center gap-3 font-type text-xs">
              <span className="text-smoke">Trust your gut? <span className="text-blood-bright">−{c.hintCost} points.</span></span>
              <button onClick={take} disabled={busy} className="text-paper underline-offset-4 hover:underline disabled:opacity-50">{busy ? 'Thinking…' : 'Yes'}</button>
              <button onClick={() => setConfirm(false)} className="text-smoke underline-offset-4 hover:underline">No</button>
            </div>
          ) : (
            <button onClick={() => setConfirm(true)} className="w-full rounded-sm border border-brass/60 py-2 font-type text-[11px] uppercase tracking-[0.3em] text-brass transition hover:bg-brass hover:text-ink">
              {c.hints.length ? 'Another hunch' : 'I have a hunch…'}
            </button>
          )}
        </div>
      )}
      {error && <p className="mt-2 font-type text-xs text-blood-bright">{error}</p>}
    </div>
  );
}
