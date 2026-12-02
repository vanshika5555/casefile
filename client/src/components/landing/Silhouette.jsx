/** Generic suspect silhouette — no real likeness, just a shape and a tint. */
export default function Silhouette({ variant = 'plain', tint = '#2b2723', className = '' }) {
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`sil-bg-${variant}`} cx="50%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#3a352f" />
          <stop offset="100%" stopColor={tint} />
        </radialGradient>
      </defs>
      <rect width="100" height="120" fill={`url(#sil-bg-${variant})`} />
      <g fill="#0d0c0b">
        <path d="M12 120 C12 88 30 74 50 74 C70 74 88 88 88 120Z" />
        <circle cx="50" cy="46" r="19" />
        {variant === 'hat' && (
          <>
            <ellipse cx="50" cy="32" rx="31" ry="5" />
            <path d="M33 32 C33 16 40 12 50 12 C60 12 67 16 67 32Z" />
          </>
        )}
        {variant === 'bun' && <circle cx="50" cy="22" r="9" />}
        {variant === 'glasses' && null}
      </g>
      {variant === 'glasses' && (
        <g fill="none" stroke="#8a8278" strokeWidth="1.6">
          <circle cx="42" cy="46" r="5" />
          <circle cx="58" cy="46" r="5" />
          <path d="M47 46h6" />
        </g>
      )}
      {variant === 'unknown' && (
        <text x="50" y="58" textAnchor="middle" fontFamily="Playfair Display, Georgia, serif" fontSize="30" fontWeight="800" fill="#d8323d">?</text>
      )}
    </svg>
  );
}
