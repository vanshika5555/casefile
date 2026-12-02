import { useEffect, useState } from 'react';
import { roomUrl, ROOM_NAMES } from '../../lib/assets.js';
import ClueCard from './ClueCard.jsx';
import LockedCard from '../puzzles/LockedCard.jsx';

/** flashlight sweep over the room, then the evidence appears */
export default function SearchModal({ roomId, clues, firstTime, onClose, onSolve }) {
  const [phase, setPhase] = useState(firstTime ? 'searching' : 'found');

  useEffect(() => {
    if (phase !== 'searching') return;
    const t = setTimeout(() => setPhase('found'), 2600);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[75] overflow-y-auto bg-ink/95 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Searching ${ROOM_NAMES[roomId]}`}>
      <div className="mx-auto max-w-4xl px-5 py-10">
        <div className="flex items-center justify-between">
          <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">{phase === 'searching' ? 'Searching…' : 'Search complete'}</div>
          <button onClick={onClose} className="font-type text-xs uppercase tracking-[0.25em] text-smoke hover:text-paper">
            Close ✕
          </button>
        </div>
        <h2 className="mt-2 font-display text-4xl sm:text-5xl">{ROOM_NAMES[roomId]}</h2>

        <div className="relative mt-6 overflow-hidden rounded-sm border border-ash">
          <img src={roomUrl(roomId)} alt="" className="aspect-[16/8] w-full object-cover" />
          {phase === 'searching' && <div className="search-beam absolute inset-0" />}
          {phase === 'found' && <div className="absolute inset-0 bg-ink/40" />}
        </div>

        {phase === 'found' && (
          <div className="mt-8">
            {clues.length === 0 ? (
              <p className="font-display text-2xl text-paper-dim">Nothing here. Or nothing you can see.</p>
            ) : (
              <>
                <p className="font-type text-sm text-smoke">
                  {clues.length} piece{clues.length > 1 ? 's' : ''} of evidence {firstTime ? 'found' : 'from this room'}. They're on your evidence board now.{clues.some((c) => c.locked) ? ' Some are locked — solve them to read them.' : ''}
                </p>
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {clues.map((c, i) => (
                    <div key={c.id} className="animate-[fadein_0.6s_ease_both]" style={{ animationDelay: `${i * 0.25}s` }}>
                      {c.locked ? <LockedCard clue={c} onSolve={onSolve} /> : <ClueCard clue={c} />}
                    </div>
                  ))}
                </div>
              </>
            )}
            <button onClick={onClose} className="mt-8 rounded-sm border border-ash px-5 py-2.5 font-type text-xs uppercase tracking-[0.25em] text-paper-dim hover:border-blood-bright hover:text-paper">
              Back to the case
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
