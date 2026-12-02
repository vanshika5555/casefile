import { ROOM_NAMES } from '../../lib/assets.js';

/** a manila evidence tag */
export default function ClueCard({ clue, pinned, onPin, tag, className = '' }) {
  return (
    <article className={`relative rotate-[-0.6deg] rounded-sm bg-[#d9ccb2] p-4 text-ink shadow-[0_14px_30px_rgba(0,0,0,0.55)] odd:rotate-[0.8deg] ${className}`}>
      <div className="absolute -top-2 left-6 h-4 w-10 rounded-sm bg-[#c9b48a]/90" />
      <div className="flex items-start justify-between gap-3">
        <div className="font-type text-[10px] uppercase tracking-[0.3em] text-ink/60">
          Exhibit {clue.id.toUpperCase()} · {ROOM_NAMES[clue.roomId] || clue.roomId}
        </div>
        {onPin && (
          <button
            onClick={() => onPin(clue.id)}
            aria-pressed={pinned}
            title={pinned ? 'Unpin from board' : 'Pin to board'}
            className={`-mr-1 -mt-1 rounded-full px-2 py-0.5 font-type text-[10px] uppercase tracking-widest transition ${pinned ? 'bg-blood text-paper' : 'bg-ink/10 text-ink/70 hover:bg-ink/20'}`}
          >
            {pinned ? 'Pinned' : 'Pin'}
          </button>
        )}
      </div>
      <h3 className="mt-2 font-display text-xl leading-tight">{clue.title}</h3>
      <p className="mt-1.5 font-type text-[13px] leading-snug text-ink/80">{clue.description}</p>
      {tag && <div className="mt-3">{tag}</div>}
    </article>
  );
}
