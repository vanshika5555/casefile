import { useId } from 'react';

/** Generic suspect silhouette — no real likeness, just a shape, a tint and (sometimes) eyes. */
export default function Silhouette({ variant = 'plain', tint = '#1c1a18', eyes = false, eyesClass = '', className = '' }) {
  const id = `sil${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="25%" r="85%">
          <stop offset="0%" stopColor="#2a2724" />
          <stop offset="100%" stopColor={tint} />
        </radialGradient>
        <filter id={`${id}-glow`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="100" height="120" fill={`url(#${id}-bg)`} />
      <g fill="#030303">
        <path d="M12 120 C12 88 30 74 50 74 C70 74 88 88 88 120Z" />
        <circle cx="50" cy="46" r="19" />
        {variant === 'hat' && (
          <>
            <ellipse cx="50" cy="32" rx="31" ry="5" />
            <path d="M33 32 C33 16 40 12 50 12 C60 12 67 16 67 32Z" />
          </>
        )}
        {variant === 'bun' && <circle cx="50" cy="22" r="9" />}
      </g>
      {variant === 'glasses' && (
        <g fill="none" stroke="#6a645d" strokeWidth="1.6">
          <circle cx="42" cy="46" r="5" />
          <circle cx="58" cy="46" r="5" />
          <path d="M47 46h6" />
        </g>
      )}
      {variant === 'dead' && (
        <g stroke="#7a736b" strokeWidth="1.8" strokeLinecap="round">
          <path d="M38 41l7 7M45 41l-7 7M55 41l7 7M62 41l-7 7" />
        </g>
      )}
      {eyes && (
        <g className={eyesClass} filter={`url(#${id}-glow)`} fill="#ff2323">
          <ellipse cx="43" cy="47" rx="3.4" ry="1.4" />
          <ellipse cx="57" cy="47" rx="3.4" ry="1.4" />
        </g>
      )}
    </svg>
  );
}
