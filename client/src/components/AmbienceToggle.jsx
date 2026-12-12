import { useEffect, useState } from 'react';
import { isAmbienceOn, onAmbienceChange, releaseAmbience, retainAmbience, setWeather, startAmbience, stopAmbience, wantsAmbience } from '../lib/ambience.js';

/** floating sound switch for the game pages; resumes on the first tap if it was on last time */
export default function AmbienceToggle({ weather }) {
  const [on, setOn] = useState(isAmbienceOn());

  useEffect(() => onAmbienceChange(setOn), []);
  useEffect(() => setWeather(weather), [weather]);

  // browsers only allow audio after a gesture: if the player had it on, start on their first tap
  useEffect(() => {
    if (isAmbienceOn() || !wantsAmbience()) return;
    const go = () => startAmbience();
    window.addEventListener('pointerdown', go, { once: true });
    return () => window.removeEventListener('pointerdown', go);
  }, []);

  useEffect(() => {
    retainAmbience();
    return releaseAmbience;
  }, []);

  return (
    <button
      onClick={() => (on ? stopAmbience() : startAmbience())}
      className="fixed bottom-24 right-4 z-[65] flex items-center gap-2 rounded-full border border-ash bg-ink/85 px-3.5 py-2 font-type text-[10px] uppercase tracking-[0.25em] text-paper-dim backdrop-blur transition hover:border-blood-bright hover:text-paper sm:right-6"
      aria-pressed={on}
      title={on ? 'Turn the atmosphere off' : 'Rain, wind, a clock, and a heartbeat in interrogations'}
    >
      <span className={`h-2 w-2 rounded-full ${on ? 'glow-pulse bg-blood-bright' : 'bg-smoke'}`} />
      <span className="hidden sm:inline">{on ? 'Atmosphere on' : 'Atmosphere off'}</span>
      <span className="sm:hidden">{on ? '♪' : '♪̸'}</span>
    </button>
  );
}
