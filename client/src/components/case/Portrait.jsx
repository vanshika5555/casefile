import { useState } from 'react';
import Silhouette from '../landing/Silhouette.jsx';
import { portraitUrl } from '../../lib/assets.js';

/** Painted portrait with a silhouette fallback. `dead` drains the colour and crosses it out. */
export default function Portrait({ id, name = '', gender, dead = false, className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = portraitUrl(id);

  return (
    <div className={`relative overflow-hidden bg-ink ${className}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${dead ? 'grayscale contrast-125 brightness-75' : ''}`}
        />
      ) : (
        <Silhouette variant={gender === 'female' ? 'bun' : 'plain'} className="h-full w-full" />
      )}
      {dead && (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(80,0,4,0.55),transparent_60%)]" />
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 -rotate-6 border-2 border-blood-bright bg-ink/70 px-2 py-0.5 font-type text-[10px] uppercase tracking-[0.3em] text-blood-bright">
            Deceased
          </div>
        </>
      )}
    </div>
  );
}
