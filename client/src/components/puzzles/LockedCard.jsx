import { ROOM_NAMES } from '../../lib/assets.js';
import { PUZZLE_NAMES } from './PuzzleModal.jsx';

export const ICON = { code: '🔐', cipher: '✉', fingerprint: '🖐', slider: '🧩', flashlight: '🔦', fuse: '⚡', memory: '🃏', morse: '📡', musicbox: '🎼', letter: '📜', hidden: '🔍', desk: '🖋', spot: '🖼', shelf: '📚', alibi: '🕰' };

export default function LockedCard({ clue, onSolve, disabled }) {
  return (
    <article className="relative flex flex-col justify-between rounded-sm border border-dashed border-brass/60 bg-[repeating-linear-gradient(135deg,#15120d_0_12px,#1b170f_12px_24px)] p-4 shadow-[0_14px_30px_rgba(0,0,0,0.55)]">
      <div>
        <div className="font-type text-[10px] uppercase tracking-[0.3em] text-brass/80">
          Exhibit {clue.id.toUpperCase()} · {ROOM_NAMES[clue.roomId] || clue.roomId}
        </div>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-3xl" aria-hidden="true">{ICON[clue.lock.type]}</span>
          <h3 className="font-display text-xl leading-tight text-paper">{PUZZLE_NAMES[clue.lock.type]}</h3>
        </div>
        <p className="mt-2 font-type text-[12px] leading-snug text-paper-dim">{clue.lock.prompt}</p>
      </div>
      {onSolve && (
        <button
          onClick={() => onSolve(clue)}
          disabled={disabled}
          className="mt-4 w-full rounded-sm border border-brass py-2 font-type text-[11px] uppercase tracking-[0.3em] text-brass transition hover:bg-brass hover:text-ink disabled:opacity-40"
        >
          Solve to unlock
        </button>
      )}
    </article>
  );
}
