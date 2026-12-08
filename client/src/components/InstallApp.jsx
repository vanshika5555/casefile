import { useState } from 'react';
import { useInstall } from '../lib/install.js';

/** "Install the app" — native prompt on Android/desktop Chrome, instructions on iOS */
export default function InstallApp({ variant = 'card' }) {
  const app = useInstall();
  const [iosHelp, setIosHelp] = useState(false);
  if (app.mode === 'installed' || app.mode === 'none') return null;

  const onClick = () => (app.mode === 'prompt' ? app.install() : setIosHelp((v) => !v));

  if (variant === 'link')
    return (
      <button onClick={onClick} className="font-type text-xs uppercase tracking-[0.2em] text-blood-bright hover:text-paper">
        ⬇ Install app
      </button>
    );

  return (
    <div className="rounded-sm border border-blood-bright/40 bg-blood/10 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img src="/icons/icon-192.png" alt="" className="h-14 w-14 rounded-xl border border-ash" />
          <div>
            <div className="font-display text-2xl leading-tight">Take the case home</div>
            <div className="font-type text-xs text-smoke">Install CASEFILE as an app. Full screen, one tap from your home screen.</div>
          </div>
        </div>
        <button onClick={onClick} className="rounded-sm border border-blood-bright bg-blood px-5 py-2.5 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood-bright">
          Install
        </button>
      </div>
      {iosHelp && (
        <p className="mt-4 font-type text-xs leading-relaxed text-paper-dim">
          On iPhone: tap the <strong className="text-paper">Share</strong> button in Safari, then <strong className="text-paper">Add to Home Screen</strong>.
        </p>
      )}
    </div>
  );
}
