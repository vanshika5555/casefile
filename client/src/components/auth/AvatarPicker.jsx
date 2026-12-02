import Avatar from './Avatar.jsx';
import { AVATAR_VARIANTS, AVATAR_TINTS } from '../../lib/ranks.js';

export default function AvatarPicker({ value, onChange }) {
  const v = value || { variant: 'plain', tint: 'ash' };
  return (
    <div>
      <div className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke">Your silhouette</div>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {AVATAR_VARIANTS.map((variant) => (
          <button
            key={variant}
            type="button"
            onClick={() => onChange({ ...v, variant })}
            className={`overflow-hidden rounded-sm border-2 transition ${v.variant === variant ? 'border-blood-bright' : 'border-ash hover:border-smoke'}`}
            aria-label={`Silhouette ${variant}`}
            aria-pressed={v.variant === variant}
          >
            <Avatar avatar={{ variant, tint: v.tint }} className="block aspect-[5/6] w-full" />
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        {Object.entries(AVATAR_TINTS).map(([tint, color]) => (
          <button
            key={tint}
            type="button"
            onClick={() => onChange({ ...v, tint })}
            className={`h-7 w-7 rounded-full border-2 transition ${v.tint === tint ? 'border-blood-bright scale-110' : 'border-ash'}`}
            style={{ background: `radial-gradient(circle at 35% 30%, #3a3530, ${color})` }}
            aria-label={`Tint ${tint}`}
            aria-pressed={v.tint === tint}
          />
        ))}
      </div>
    </div>
  );
}
