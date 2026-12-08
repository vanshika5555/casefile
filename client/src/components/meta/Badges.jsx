import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

const GLYPH = {
  first_blood: '🩸', sharp_eye: '👁', clean_hands: '🧤', silent_witness: '🤐', quick_study: '⏱', perfect_night: '🌑',
  locksmith: '🗝', hot_streak: '🔥', relentless: '⛓', night_shift: '🌙', week_of_nights: '🕯', wrong_man: '⚖',
};
let catalog = null;

export function useCatalog() {
  const [list, setList] = useState(catalog);
  useEffect(() => {
    if (catalog) return;
    api('/users/achievements/catalog', { auth: false }).then((r) => {
      catalog = r.achievements;
      setList(catalog);
    });
  }, []);
  return list;
}

export function Badge({ a, unlockedAt, size = 'md' }) {
  const on = !!unlockedAt;
  return (
    <div
      title={on ? `${a.name} — ${a.desc}` : `Locked — ${a.desc}`}
      className={`flex items-center gap-3 rounded-sm border p-3 transition ${on ? 'border-blood-bright/60 bg-blood/15' : 'border-ash bg-soot opacity-50 grayscale'}`}
    >
      <span className={`flex shrink-0 items-center justify-center rounded-full border ${on ? 'border-blood-bright bg-ink shadow-[0_0_18px_rgba(196,20,31,0.45)]' : 'border-ash bg-ink'} ${size === 'lg' ? 'h-14 w-14 text-3xl' : 'h-10 w-10 text-xl'}`}>
        {GLYPH[a.id] || '★'}
      </span>
      <div className="min-w-0">
        <div className={`font-display leading-tight ${size === 'lg' ? 'text-2xl' : 'text-lg'}`}>{a.name}</div>
        <div className="font-type text-[11px] leading-snug text-smoke">{a.desc}</div>
      </div>
    </div>
  );
}

export default function Badges({ achievements = [] }) {
  const list = useCatalog();
  if (!list) return null;
  const at = Object.fromEntries(achievements.map((x) => [x.id, x.at]));
  const count = list.filter((a) => at[a.id]).length;
  return (
    <div className="rounded-sm border border-ash bg-soot/60 p-6">
      <div className="flex items-center justify-between">
        <div className="font-type text-xs uppercase tracking-[0.3em] text-smoke">Achievements</div>
        <span className="font-type text-[11px] text-smoke">{count} / {list.length}</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[...list].sort((a, b) => !!at[b.id] - !!at[a.id]).map((a) => (
          <Badge key={a.id} a={a} unlockedAt={at[a.id]} />
        ))}
      </div>
    </div>
  );
}
