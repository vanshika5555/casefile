import { useEffect, useState } from 'react';

const SCENES = [
  'A monsoon wedding in an old Kolkata mansion, 1962',
  'A Diwali party in a Rajasthani haveli',
  'A snowed-in ski lodge in the Alps, 1930s',
  'A film star’s birthday at a Bombay bungalow, 1975',
  'A séance in a Victorian manor in Edinburgh',
];

export const DIFFS = {
  easy: { label: 'Easy', cls: 'border-emerald-500/60 text-emerald-400' },
  normal: { label: 'Normal', cls: 'border-paper-dim text-paper-dim' },
  nightmare: { label: 'Nightmare', cls: 'border-blood-bright text-blood-bright' },
};

const OPTIONS = [
  {
    id: 'easy',
    title: 'Easy',
    mood: 'A quiet house. Four suspects.',
    lines: ['16 questions per suspect', 'Fewer locked exhibits', 'Generous rooms and questions', 'Score ×0.75'],
  },
  {
    id: 'normal',
    title: 'Normal',
    mood: 'The night as it was meant to be.',
    lines: ['12 questions per suspect', 'About half the evidence locked', 'Standard scoring', 'Score ×1'],
  },
  {
    id: 'nightmare',
    title: 'Nightmare',
    mood: 'Five liars. Little patience.',
    lines: ['7 questions per suspect', 'Almost everything locked', 'Waste nothing', 'Score ×1.5'],
  },
];

export default function DifficultyPicker({ onPick, onClose }) {
  const [theme, setTheme] = useState('');
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-ink/95 backdrop-blur" role="dialog" aria-modal="true" aria-label="Choose difficulty">
      <div className="mx-auto max-w-5xl px-6 py-14">
        <div className="flex items-center justify-between font-type text-xs uppercase tracking-[0.3em]">
          <span className="text-blood-bright">A new case</span>
          <button onClick={onClose} className="text-smoke hover:text-paper">Close ✕</button>
        </div>
        <h2 className="mt-3 font-display text-5xl sm:text-6xl">How dark is tonight?</h2>
        <div className="mt-8">
          <label htmlFor="scene" className="font-type text-[11px] uppercase tracking-[0.3em] text-brass">Set the scene · optional</label>
          <input
            id="scene"
            value={theme}
            onChange={(e) => setTheme(e.target.value.replace(/[<>{}`]/g, '').slice(0, 140))}
            placeholder="Leave empty for a surprise, or describe where and when it happens"
            className="mt-2 w-full rounded-sm border border-ash bg-ink px-4 py-3 font-display text-xl text-paper outline-none placeholder:text-smoke/70 focus:border-brass"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {SCENES.map((s) => (
              <button key={s} type="button" onClick={() => setTheme(s)} className="rounded-full border border-ash px-3 py-1 font-type text-[11px] text-paper-dim hover:border-brass hover:text-paper">
                {s}
              </button>
            ))}
          </div>
          <p className="mt-2 font-type text-[11px] text-smoke">The AI builds the house, the guests and the murder around it. It always happens in one big house.</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              onClick={() => onPick(o.id, theme)}
              className={`group relative flex flex-col overflow-hidden rounded-sm border p-6 text-left transition hover:-translate-y-1 ${
                o.id === 'nightmare'
                  ? 'border-blood-bright/70 bg-[radial-gradient(ellipse_at_top,rgba(125,10,16,0.45),transparent_70%)] hover:shadow-[0_0_60px_rgba(196,20,31,0.35)]'
                  : 'border-ash bg-soot hover:border-paper-dim'
              }`}
            >
              <span className={`font-type text-[10px] uppercase tracking-[0.35em] ${DIFFS[o.id].cls.split(' ')[1]}`}>{o.id === 'normal' ? 'Recommended' : o.id === 'easy' ? 'For a first night' : 'Not for the faint'}</span>
              <span className={`mt-2 font-display text-4xl ${o.id === 'nightmare' ? 'glitch text-blood-bright' : ''}`} data-text={o.title}>{o.title}</span>
              <span className="mt-1 font-display text-lg italic text-paper-dim">{o.mood}</span>
              <ul className="mt-5 space-y-1.5 font-type text-xs text-paper-dim">
                {o.lines.map((l) => (
                  <li key={l} className="flex gap-2"><span className="text-blood-bright">·</span>{l}</li>
                ))}
              </ul>
              <span className="mt-6 font-type text-[11px] uppercase tracking-[0.3em] text-smoke group-hover:text-paper">Open the file →</span>
            </button>
          ))}
        </div>
        <p className="mt-8 text-center font-type text-xs text-smoke">Every difficulty gets 3 hunches (−100 each) if you get stuck.</p>
      </div>
    </div>
  );
}
