/** Original jump-scare face. Drawn in SVG, distorted with turbulence. */
export default function ScareFace() {
  return (
    <div className="scare pointer-events-none fixed inset-0 z-[85] flex items-center justify-center bg-black" style={{ opacity: 0, visibility: 'hidden' }} aria-hidden="true">
      <svg className="scare-face h-[115vh] max-w-none" viewBox="0 0 400 500">
        <defs>
          <radialGradient id="skin" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#d8d0c2" />
            <stop offset="55%" stopColor="#8f877b" />
            <stop offset="100%" stopColor="#1a1715" />
          </radialGradient>
          <radialGradient id="socket" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000" />
            <stop offset="75%" stopColor="#050303" />
            <stop offset="100%" stopColor="#3a2c26" />
          </radialGradient>
          <filter id="warp">
            <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="22" />
          </filter>
          <filter id="red-glow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="400" height="500" fill="#000" />
        <g filter="url(#warp)">
          <ellipse cx="200" cy="250" rx="128" ry="190" fill="url(#skin)" />
          {/* sockets */}
          <ellipse cx="148" cy="210" rx="40" ry="50" fill="url(#socket)" transform="rotate(-8 148 210)" />
          <ellipse cx="254" cy="206" rx="42" ry="54" fill="url(#socket)" transform="rotate(10 254 206)" />
          {/* mouth — stretched too far */}
          <path d="M150 330 C160 300 240 298 252 330 C262 380 240 455 200 470 C160 455 138 380 150 330Z" fill="#050303" />
          <path d="M162 338 l8 14 l7 -12 l8 15 l7 -13 l8 14 l7 -12 l8 15 l7 -14 l9 12" fill="none" stroke="#bfb6a6" strokeWidth="3" />
          {/* nose slits */}
          <path d="M192 270 l-6 22 M210 270 l6 22" stroke="#120e0c" strokeWidth="5" strokeLinecap="round" />
          {/* cracks */}
          <g stroke="#2a2420" strokeWidth="2" fill="none">
            <path d="M120 120 l18 30 l-6 22 l14 18" />
            <path d="M290 140 l-14 26 l8 20 l-12 24" />
            <path d="M110 300 l20 12 l-4 26" />
          </g>
          {/* hair falling over the face */}
          <g stroke="#030303" strokeWidth="9" fill="none" strokeLinecap="round">
            <path d="M80 40 C100 160 70 260 96 420" />
            <path d="M110 30 C130 150 104 220 120 330" />
            <path d="M320 40 C300 170 336 270 304 430" />
            <path d="M290 30 C276 140 300 200 284 300" />
            <path d="M200 20 C190 70 214 100 204 140" />
            <path d="M150 25 C160 90 138 130 150 170" />
          </g>
        </g>
        {/* pupils — the only colour */}
        <g filter="url(#red-glow)" fill="#ff1f1f">
          <circle cx="152" cy="214" r="5" />
          <circle cx="250" cy="210" r="5" />
        </g>
      </svg>
    </div>
  );
}
