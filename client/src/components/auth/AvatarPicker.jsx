import { useState } from 'react';
import Avatar from './Avatar.jsx';
import { AVATAR_VARIANTS, AVATAR_TINTS } from '../../lib/ranks.js';
import { AVATAR_PORTRAITS } from '../../lib/assets.js';

export const randomPortrait = () => AVATAR_PORTRAITS[Math.floor(Math.random() * AVATAR_PORTRAITS.length)];

export default function AvatarPicker({ value, onChange }) {
  const v = { variant: 'plain', tint: 'ash', ...(value || {}) };
  const usingFace = v.portrait && v.portrait !== 'none';
  const [tab, setTab] = useState(usingFace || !v.portrait ? 'face' : 'shadow');

  return (
    <div>
      <div className="flex items-center gap-4 font-type text-[11px] uppercase tracking-[0.25em]">
        <span className="text-smoke">Your face</span>
        <span className="flex rounded-sm border border-ash p-0.5">
          {[
            ['face', 'Portrait'],
            ['shadow', 'Silhouette'],
          ].map(([k, label]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-sm px-2.5 py-1 ${tab === k ? 'bg-blood text-paper' : 'text-smoke hover:text-paper'}`}>
              {label}
            </button>
          ))}
        </span>
      </div>

      {tab === 'face' ? (
        <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-8">
          {AVATAR_PORTRAITS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange({ ...v, portrait: id })}
              className={`overflow-hidden rounded-sm border-2 transition ${v.portrait === id ? 'border-blood-bright' : 'border-ash hover:border-smoke'}`}
              aria-label={`Portrait ${id}`}
              aria-pressed={v.portrait === id}
            >
              <Avatar avatar={{ portrait: id }} className="aspect-[4/5] w-full" />
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {AVATAR_VARIANTS.map((variant) => (
              <button
                key={variant}
                type="button"
                onClick={() => onChange({ ...v, variant, portrait: 'none' })}
                className={`overflow-hidden rounded-sm border-2 transition ${!usingFace && v.variant === variant ? 'border-blood-bright' : 'border-ash hover:border-smoke'}`}
                aria-label={`Silhouette ${variant}`}
                aria-pressed={!usingFace && v.variant === variant}
              >
                <Avatar avatar={{ variant, tint: v.tint, portrait: 'none' }} className="block aspect-[5/6] w-full" />
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            {Object.entries(AVATAR_TINTS).map(([tint, color]) => (
              <button
                key={tint}
                type="button"
                onClick={() => onChange({ ...v, tint, portrait: 'none' })}
                className={`h-7 w-7 rounded-full border-2 transition ${v.tint === tint ? 'scale-110 border-blood-bright' : 'border-ash'}`}
                style={{ background: `radial-gradient(circle at 35% 30%, #3a3530, ${color})` }}
                aria-label={`Tint ${tint}`}
                aria-pressed={v.tint === tint}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
