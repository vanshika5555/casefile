import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

const PUZZLE = {
  code: 'Combination lock', cipher: 'Cipher wheel', fingerprint: 'Fingerprints', slider: 'Torn photograph', flashlight: 'Flashlight hunt',
  fuse: 'Fuse box', memory: 'Face-down photos', morse: 'Morse tapping', musicbox: 'Music box', letter: 'Torn letter',
  hidden: 'Hidden objects', desk: 'Writing desk', spot: 'Spot the difference', shelf: 'Bookcase',
};
const DIFF = { easy: 'Easy', normal: 'Normal', nightmare: 'Nightmare' };

function Tile({ label, value }) {
  return (
    <div className="rounded-sm border border-ash bg-soot p-4">
      <div className="font-display text-3xl">{value ?? '—'}</div>
      <div className="mt-1 font-type text-[10px] uppercase tracking-[0.25em] text-smoke">{label}</div>
    </div>
  );
}

/** score of each case, oldest to newest: solved in red, wrong accusations as a cross on the floor */
function ScoreChart({ history }) {
  const W = 640, H = 200, padL = 40, padB = 24, padT = 12;
  const top = Math.max(500, ...history.map((h) => h.score));
  const step = top > 2000 ? 1000 : 500;
  const max = Math.ceil(top / step) * step; // axis ends on a round number above the best score
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const bw = (W - padL - 8) / history.length;
  const y = (v) => H - padB - (v / max) * (H - padB - padT);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Score for each case, oldest to newest">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - 4} y1={y(t)} y2={y(t)} stroke="#2a2420" />
          <text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#8c847a" fontFamily="monospace">{t}</text>
        </g>
      ))}
      {history.map((h, i) => {
        const x = padL + i * bw + bw * 0.18;
        const w = Math.max(3, bw * 0.64);
        return h.correct ? (
          <rect key={i} x={x} y={y(h.score)} width={w} height={H - padB - y(h.score)} rx="2" fill={h.daily ? '#e0313c' : '#9b1b22'}>
            <title>{`${h.title} · ${h.score} pts · ${DIFF[h.difficulty]}${h.daily ? ' · daily' : ''}`}</title>
          </rect>
        ) : (
          <text key={i} x={x + w / 2} y={H - padB - 3} textAnchor="middle" fontSize="12" fill="#8c847a">
            ✕<title>{`${h.title} · wrong suspect`}</title>
          </text>
        );
      })}
      <line x1={padL} x2={W - 4} y1={H - padB} y2={H - padB} stroke="#5a5048" />
      <text x={padL} y={H - 6} fontSize="10" fill="#8c847a" fontFamily="monospace">oldest</text>
      <text x={W - 4} y={H - 6} textAnchor="end" fontSize="10" fill="#8c847a" fontFamily="monospace">latest</text>
    </svg>
  );
}

export default function DetectiveRecord({ username }) {
  const [r, setR] = useState(null);
  useEffect(() => {
    api(`/users/${username}/record`, { auth: false })
      .then((d) => setR(d.record))
      .catch(() => setR(false));
  }, [username]);
  if (!r) return null;

  return (
    <div className="rounded-sm border border-ash bg-soot/60 p-6">
      <div className="font-type text-xs uppercase tracking-[0.3em] text-smoke">Detective record</div>
      {r.played === 0 ? (
        <p className="mt-3 font-type text-sm text-smoke">No closed cases yet. The record starts with the first accusation.</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile label="Best score" value={r.bestScore} />
            <Tile label="Solved" value={`${r.solved} / ${r.played}`} />
            <Tile label="Avg solve time" value={r.avgMinutes != null ? (r.avgMinutes < 1 ? "<1m" : `${r.avgMinutes}m`) : null} />
            <Tile label="Fastest solve" value={r.fastestMinutes != null ? (r.fastestMinutes < 1 ? "<1m" : `${r.fastestMinutes}m`) : null} />
          </div>

          <div className="mt-8 font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim">Score per case {r.history.length < r.played ? `· last ${r.history.length}` : ''}</div>
          <div className="mt-2"><ScoreChart history={r.history} /></div>
          <div className="mt-1 flex gap-4 font-type text-[10px] text-smoke">
            <span><span className="mr-1 inline-block h-2 w-2 bg-[#9b1b22]" />solved</span>
            <span><span className="mr-1 inline-block h-2 w-2 bg-[#e0313c]" />daily case</span>
            <span>✕ wrong suspect</span>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div>
              <div className="font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim">Accuracy by difficulty</div>
              <ul className="mt-3 space-y-3">
                {r.byDifficulty.map((d) => {
                  const pct = d.played ? Math.round((d.solved / d.played) * 100) : 0;
                  return (
                    <li key={d.difficulty}>
                      <div className="flex justify-between font-type text-xs">
                        <span className="text-paper">{DIFF[d.difficulty]}</span>
                        <span className="text-smoke">{d.played ? `${d.solved} of ${d.played} · ${pct}%` : 'not played'}</span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-ash/60">
                        <div className="h-2 rounded-full bg-blood-bright" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <div className="font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim">Puzzles</div>
              {r.puzzles.length === 0 ? (
                <p className="mt-3 font-type text-xs text-smoke">No locks met yet.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {r.puzzles.slice(0, 8).map((p) => {
                    const total = p.solved + p.skipped + p.untouched;
                    return (
                      <li key={p.type} title={`${p.solved} solved · ${p.skipped} given up · ${p.untouched} left locked`}>
                        <div className="flex justify-between font-type text-xs">
                          <span className="text-paper">{PUZZLE[p.type] || p.type}</span>
                          <span className="text-smoke">{p.solved}/{total} solved</span>
                        </div>
                        <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-ash/60">
                          <div className="bg-brass" style={{ width: `${(p.solved / total) * 100}%` }} />
                          <div className="bg-blood" style={{ width: `${(p.skipped / total) * 100}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="mt-2 flex gap-4 font-type text-[10px] text-smoke">
                <span><span className="mr-1 inline-block h-2 w-2 bg-brass" />solved</span>
                <span><span className="mr-1 inline-block h-2 w-2 bg-blood" />given up</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
