import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { ROOM_NAMES } from '../../lib/assets.js';
import CodeLock from './CodeLock.jsx';
import CipherWheel from './CipherWheel.jsx';
import Fingerprint from './Fingerprint.jsx';
import SlidingTiles from './SlidingTiles.jsx';
import FlashlightHunt from './FlashlightHunt.jsx';
import FuseBox from './FuseBox.jsx';
import MemoryPairs from './MemoryPairs.jsx';
import MorseWall from './MorseWall.jsx';
import MusicBox from './MusicBox.jsx';
import TornLetter from './TornLetter.jsx';
import HiddenObjects from './HiddenObjects.jsx';
import WritingDesk from './WritingDesk.jsx';
import SpotDifference from './SpotDifference.jsx';
import Bookshelf from './Bookshelf.jsx';
import AlibiGrid from './AlibiGrid.jsx';

export const PUZZLE_NAMES = {
  code: 'Combination lock',
  cipher: 'Coded note',
  fingerprint: 'Fingerprint match',
  slider: 'Torn photograph',
  flashlight: 'Something in the dark',
  fuse: 'The fuse box',
  memory: 'Face-down photographs',
  morse: 'Tapping in the wall',
  musicbox: 'The music box',
  letter: 'The torn letter',
  hidden: 'Left behind',
  desk: 'The writing desk',
  spot: 'An hour apart',
  shelf: 'The bookcase',
  alibi: 'Where was everyone?',
};

const GAMES = { code: CodeLock, cipher: CipherWheel, fingerprint: Fingerprint, slider: SlidingTiles, flashlight: FlashlightHunt, fuse: FuseBox, memory: MemoryPairs, morse: MorseWall, musicbox: MusicBox, letter: TornLetter, hidden: HiddenObjects, desk: WritingDesk, spot: SpotDifference, shelf: Bookshelf, alibi: AlibiGrid };

// practice: { label, check(body) -> solved, hint() -> hint, onAgain } — the training room, no case and no score
export default function PuzzleModal({ caseId, clue, onUnlocked, onClose, practice = null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [solved, setSolved] = useState(null); // unlocked clue
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [hint, setHint] = useState(null);
  const [hintAsk, setHintAsk] = useState(false);

  const takeHint = async () => {
    setHintAsk(false);
    try {
      if (practice) setHint(await practice.hint());
      else setHint((await api(`/cases/${caseId}/clues/${clue.id}/hint`, { method: 'POST' })).hint);
    } catch (err) {
      setError(err.message);
    }
  };
  const Game = GAMES[clue.lock.type];

  const call = useCallback(
    async (body) => {
      setBusy(true);
      setError('');
      try {
        if (practice) {
          const ok = await practice.check(body);
          if (ok) setSolved({ practice: true });
          return ok;
        }
        const d = await api(`/cases/${caseId}/clues/${clue.id}/unlock`, { method: 'POST', body });
        if (d.solved) {
          setSolved(d.clue);
          onUnlocked(d.clue);
        }
        return d.solved;
      } catch (err) {
        setError(err.message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [caseId, clue.id, onUnlocked, practice]
  );

  const submit = useCallback((answer) => call({ answer }), [call]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[79] overflow-y-auto bg-ink/97 backdrop-blur" role="dialog" aria-modal="true" aria-label={PUZZLE_NAMES[clue.lock.type]}>
      <div className={`mx-auto px-5 py-10 ${clue.lock.type === 'spot' ? 'max-w-6xl' : clue.lock.type === 'alibi' ? 'max-w-5xl' : 'max-w-3xl'}`}>
        <div className="flex items-center justify-between font-type text-xs uppercase tracking-[0.3em]">
          <span className="text-blood-bright">
            {practice ? practice.label : <>Locked evidence · {ROOM_NAMES[clue.roomId] || clue.roomId}</>}
          </span>
          <button onClick={onClose} className="text-smoke hover:text-paper">Close ✕</button>
        </div>
        <h2 className="mt-3 font-display text-4xl sm:text-5xl">{PUZZLE_NAMES[clue.lock.type]}</h2>
        <p className="mt-2 max-w-xl font-type text-sm text-paper-dim">{clue.lock.prompt}</p>

        <div className="mt-8">
          {solved?.practice ? (
            <div className="flex animate-[fadein_0.6s_ease] flex-col items-center text-center">
              <div className="stamp">Solved</div>
              <p className="mt-6 font-display text-2xl italic text-paper">{practice.result}</p>
              <div className="mt-8 flex gap-3">
                <button onClick={practice.onAgain} className="rounded-sm border border-blood-bright bg-blood px-7 py-3 font-type text-xs uppercase tracking-[0.3em] text-paper hover:bg-blood-bright">Another one</button>
                <button onClick={onClose} className="rounded-sm border border-ash px-7 py-3 font-type text-xs uppercase tracking-[0.3em] text-paper-dim hover:text-paper">Back</button>
              </div>
            </div>
          ) : solved ? (
            <div className="flex animate-[fadein_0.6s_ease] flex-col items-center text-center">
              <div className="stamp">{solved.via === 'skipped' ? 'Forced open' : 'Unlocked'}</div>
              <div className="mt-6 w-full max-w-md rotate-[-1deg] bg-[#d9ccb2] p-5 text-left text-ink shadow-2xl">
                <div className="font-type text-[10px] uppercase tracking-[0.3em] text-ink/60">Exhibit {solved.id.toUpperCase()}</div>
                <h3 className="mt-1 font-display text-2xl">{solved.title}</h3>
                <p className="mt-1.5 font-type text-sm text-ink/80">{solved.description}</p>
              </div>
              <button onClick={onClose} className="mt-8 rounded-sm border border-blood-bright bg-blood px-7 py-3 font-type text-xs uppercase tracking-[0.3em] text-paper hover:bg-blood-bright">
                Add to the board
              </button>
            </div>
          ) : (
            <>
              {hint && (
                <div className="mb-6 animate-[fadein_0.5s_ease] rounded-sm border border-brass/50 bg-[#14110b] px-5 py-3 font-display text-lg italic text-paper">
                  <span className="mr-2 font-type text-[10px] not-italic uppercase tracking-[0.3em] text-brass">Hint</span>
                  {hint.text}
                </div>
              )}
              <Game params={clue.lock.params} submit={submit} busy={busy} hint={hint} />
            </>
          )}
        </div>

        {error && <p className="mt-4 text-center font-type text-sm text-blood-bright">{error}</p>}

        {!solved && (
          <div className="mt-10 flex flex-col items-center gap-4 text-center">
            {!hint &&
              (hintAsk ? (
                <span className="font-type text-xs text-smoke">
                  Take a hint? <span className="text-brass">{practice ? 'Free in training.' : '−25 points.'}</span>
                  <button onClick={takeHint} className="ml-3 text-paper underline-offset-4 hover:underline">Yes</button>
                  <button onClick={() => setHintAsk(false)} className="ml-3 text-smoke underline-offset-4 hover:underline">No</button>
                </span>
              ) : (
                <button onClick={() => setHintAsk(true)} className="rounded-sm border border-brass/60 px-5 py-2 font-type text-[11px] uppercase tracking-[0.25em] text-brass hover:bg-brass hover:text-ink">
                  {practice ? 'Hint' : 'Hint · −25'}
                </button>
              ))}
            {practice ? (
              <button onClick={practice.onAgain} className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke underline-offset-4 hover:text-paper hover:underline">Give me a different one</button>
            ) : confirmSkip ? (
              <span className="font-type text-xs text-smoke">
                Give up and force it open? <span className="text-blood-bright">−75 points.</span>{' '}
                <button onClick={() => call({ skip: true })} className="ml-2 text-paper underline-offset-4 hover:underline">Yes</button>
                <button onClick={() => setConfirmSkip(false)} className="ml-3 text-smoke underline-offset-4 hover:underline">No</button>
              </span>
            ) : (
              <button onClick={() => setConfirmSkip(true)} className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke underline-offset-4 hover:text-paper hover:underline">
                I give up
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
