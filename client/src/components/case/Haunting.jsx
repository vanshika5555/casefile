import { useEffect, useRef, useState } from 'react';
import ScareFace from '../landing/ScareFace.jsx';
import { shriek, slam, whisperSound } from '../../lib/ambience.js';

/**
 * The house is not empty. While you investigate, small things happen: the lights
 * stutter, something passes the edge of the screen, a whisper, a bloody handprint.
 * More often on harder cases; Nightmare can show a face, once. Off in settings or
 * with reduced motion.
 */
const KEY = 'cf-scares';
export const scaresOn = () => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};
export const setScares = (on) => {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
};

const GAP = { easy: [150, 260], normal: [75, 150], nightmare: [35, 80] }; // seconds between events

function whispersFor(c) {
  const names = (c?.suspects || []).map((s) => s.name.split(' ')[0]);
  const pick = (k) => names[k % Math.max(1, names.length)] || 'someone';
  return [
    `${pick(1)} is lying to you.`,
    'You missed something in the last room.',
    'Someone else was here that night.',
    'Don’t trust the clock.',
    `Ask ${pick(2)} about the hours after ten.`,
    'It wasn’t an accident.',
    'Look behind you.',
  ];
}

export default function Haunting({ c }) {
  const [event, setEvent] = useState(null);
  const scared = useRef(false);
  const difficulty = c?.difficulty || 'normal';

  useEffect(() => {
    if (!c || c.status !== 'open' || !scaresOn()) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const [lo, hi] = GAP[difficulty] || GAP.normal;
    const lines = whispersFor(c);
    let timer;
    const schedule = () => {
      timer = setTimeout(fire, (lo + Math.random() * (hi - lo)) * 1000);
    };
    const fire = () => {
      // never interrupt a puzzle, an accusation or a typed question
      const busy = document.querySelector('[role="dialog"]') || document.activeElement?.tagName === 'TEXTAREA' || document.hidden;
      if (!busy) {
        const kinds = ['flicker', 'shadow', 'whisper', 'hand', 'flicker'];
        if (difficulty === 'nightmare' && !scared.current && Math.random() < 0.25) kinds.push('face', 'face');
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        if (kind === 'face') scared.current = true;
        const text = lines[Math.floor(Math.random() * lines.length)];
        setEvent({ kind, text, key: Date.now(), side: Math.random() < 0.5 ? 'left' : 'right' });
        if (kind === 'whisper') whisperSound();
        if (kind === 'hand' || kind === 'flicker') slam();
        if (kind === 'face') {
          shriek();
          navigator.vibrate?.([120, 40, 200]);
        }
        setTimeout(() => setEvent(null), kind === 'whisper' ? 4200 : kind === 'hand' ? 6000 : 1600);
      }
      schedule();
    };
    schedule();
    return () => clearTimeout(timer);
  }, [c?.id, c?.status, difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!event) return null;
  if (event.kind === 'flicker') return <div key={event.key} className="haunt-flicker pointer-events-none fixed inset-0 z-[84] bg-black" aria-hidden="true" />;
  if (event.kind === 'shadow')
    return (
      <div key={event.key} className={`haunt-shadow-${event.side} pointer-events-none fixed bottom-0 z-[84] h-[85vh] w-[30vw]`} aria-hidden="true">
        <svg viewBox="0 0 100 300" className="h-full w-full" preserveAspectRatio="xMidYMax meet">
          <ellipse cx="50" cy="52" rx="22" ry="27" fill="#000" />
          <path d="M8 300 C10 170 22 92 50 88 C78 92 90 170 92 300Z" fill="#000" />
        </svg>
      </div>
    );
  if (event.kind === 'whisper')
    return (
      <div key={event.key} className="haunt-whisper pointer-events-none fixed inset-x-0 top-1/3 z-[84] text-center font-display text-3xl italic tracking-wide text-paper/80 [text-shadow:0_0_18px_rgba(196,20,31,0.8)] sm:text-5xl" aria-live="polite">
        {event.text}
      </div>
    );
  if (event.kind === 'hand')
    return (
      <svg key={event.key} viewBox="0 0 120 160" className={`haunt-hand pointer-events-none fixed z-[84] h-48 w-36 ${event.side === 'left' ? 'left-6 top-24 -rotate-12' : 'right-8 top-40 rotate-12'}`} aria-hidden="true">
        <g fill="#7d0a10" opacity="0.85">
          <ellipse cx="60" cy="105" rx="34" ry="38" />
          <rect x="24" y="30" width="13" height="62" rx="6.5" transform="rotate(-12 30 60)" />
          <rect x="42" y="12" width="13" height="72" rx="6.5" transform="rotate(-4 48 50)" />
          <rect x="62" y="10" width="13" height="74" rx="6.5" transform="rotate(4 68 48)" />
          <rect x="82" y="22" width="12" height="64" rx="6" transform="rotate(12 88 54)" />
          <rect x="2" y="88" width="34" height="13" rx="6.5" transform="rotate(-38 18 94)" />
          <path d="M46 140 l2 18 M64 142 l-1 14 M78 136 l3 16" stroke="#7d0a10" strokeWidth="4" strokeLinecap="round" />
        </g>
      </svg>
    );
  return (
    <div key={event.key} className="haunt-face" aria-hidden="true">
      <ScareFace />
    </div>
  );
}
