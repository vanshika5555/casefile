import { useState } from 'react';
import { click } from '../../lib/sfx.js';

// a logic grid: tap a square to cross it out, tap again to mark it, again to clear
export default function AlibiGrid({ params, submit, busy, hint }) {
  const { suspects, rooms, clues } = params;
  const n = suspects.length;
  const fixed = hint?.data?.fixed;
  const [marks, setMarks] = useState(() => Array.from({ length: n }, () => Array(n).fill(0))); // 0 empty, 1 ✗, 2 ✓
  const [struck, setStruck] = useState([]);
  const [wrong, setWrong] = useState(0);

  const at = (s, r) => (fixed && fixed.s === s ? (fixed.r === r ? 2 : 1) : marks[s][r]);
  const tap = (s, r) => {
    if (fixed && fixed.s === s) return;
    click();
    setMarks((m) => m.map((row, i) => (i !== s ? row : row.map((v, j) => (j === r ? (v + 1) % 3 : v)))));
  };

  const picks = suspects.map((_, s) => rooms.findIndex((_, r) => at(s, r) === 2));
  const oneEach = picks.every((p, s) => p >= 0 && rooms.filter((_, r) => at(s, r) === 2).length === 1);
  const clash = new Set(picks.filter((p, i) => p >= 0 && picks.indexOf(p) !== i));
  const ready = oneEach && clash.size === 0;

  const send = async () => {
    if (!ready || busy) return;
    const ok = await submit(picks.join(''));
    if (!ok) setWrong((w) => w + 1);
  };

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_minmax(0,18rem)]">
      <div className="overflow-x-auto">
        <table className="mx-auto border-collapse">
          <thead>
            <tr>
              <th />
              {rooms.map((rm, r) => (
                <th key={rm} className={`h-28 w-12 align-bottom ${clash.has(r) ? 'text-blood-bright' : 'text-paper-dim'}`}>
                  <span className="inline-block whitespace-nowrap pb-2 font-type text-[11px] uppercase tracking-[0.15em]" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                    {rm.replace(/^the /, '')}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {suspects.map((who, s) => (
              <tr key={who}>
                <th className="whitespace-nowrap pr-3 text-right font-display text-lg font-normal text-paper">{who}</th>
                {rooms.map((rm, r) => {
                  const v = at(s, r);
                  const inked = fixed && fixed.s === s;
                  return (
                    <td key={rm} className="p-0">
                      <button
                        type="button"
                        onClick={() => tap(s, r)}
                        aria-label={`${who} in ${rm}: ${['unknown', 'not here', 'here'][v]}`}
                        className={`flex h-12 w-12 items-center justify-center border border-ash text-2xl transition-colors ${inked ? 'bg-brass/10' : 'bg-ink hover:bg-ash/40'}`}
                      >
                        {v === 1 && <span className="font-type text-smoke">✗</span>}
                        {v === 2 && <span className={inked ? 'text-brass' : 'text-blood-bright'}>●</span>}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-center font-type text-[11px] text-smoke">Tap once to rule a room out (✗), twice to place someone there (●).</p>
      </div>

      <div>
        <p className="font-type text-[11px] uppercase tracking-[0.3em] text-brass">Statements</p>
        <ol className="mt-3 space-y-2">
          {clues.map((c, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => setStruck((x) => (x.includes(i) ? x.filter((k) => k !== i) : [...x, i]))}
                className={`text-left font-display text-lg leading-snug ${struck.includes(i) ? 'text-smoke line-through' : 'text-paper'}`}
              >
                <span className="mr-2 font-type text-xs text-smoke">{i + 1}.</span>
                {c}
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-2 font-type text-[11px] text-smoke">Tap a statement to cross it off once it is used.</p>
        <button
          type="button"
          onClick={send}
          disabled={!ready || busy}
          className="mt-6 w-full rounded-sm border border-blood bg-blood/20 px-4 py-3 font-type text-xs uppercase tracking-[0.3em] text-paper transition enabled:hover:bg-blood/40 disabled:opacity-40"
        >
          {ready ? 'Name the rooms' : clash.size ? 'Two people in one room' : 'Place everyone first'}
        </button>
        {wrong > 0 && <p className="mt-2 text-center font-type text-[11px] text-blood-bright">That isn’t how it happened. {wrong} wrong.</p>}
      </div>
    </div>
  );
}
