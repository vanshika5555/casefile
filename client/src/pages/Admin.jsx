import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import AppHeader from '../components/AppHeader.jsx';

const DIFF = { easy: 'Easy', normal: 'Normal', nightmare: 'Nightmare' };
const PUZZLE = {
  code: 'Combination lock', cipher: 'Cipher wheel', fingerprint: 'Fingerprints', slider: 'Torn photograph', flashlight: 'Flashlight hunt',
  fuse: 'Fuse box', memory: 'Face-down photos', morse: 'Morse tapping', musicbox: 'Music box', letter: 'Torn letter',
  hidden: 'Hidden objects', desk: 'Writing desk', spot: 'Spot the difference', shelf: 'Bookcase',
};
const ms = (v) => (v == null ? '—' : v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(1)} s`);

function Tile({ label, value, sub }) {
  return (
    <div className="rounded-sm border border-ash bg-soot p-4">
      <div className="font-display text-3xl">{value ?? '—'}</div>
      <div className="mt-1 font-type text-[10px] uppercase tracking-[0.25em] text-smoke">{label}</div>
      {sub && <div className="mt-1 font-type text-[11px] text-paper-dim">{sub}</div>}
    </div>
  );
}

/** opened vs closed per day: grey bar = opened, red = solved, dark red = wrong accusation */
function PerDay({ rows }) {
  const W = 700, H = 180, padL = 28, padB = 22;
  const max = Math.max(4, ...rows.map((r) => r.opened));
  const bw = (W - padL) / rows.length;
  const y = (v) => H - padB - (v / max) * (H - padB - 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Cases opened and closed per day, last 14 days">
      {[0, Math.round(max / 2), max].map((t) => (
        <g key={t}>
          <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="#2a2420" />
          <text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#958e83" fontFamily="monospace">{t}</text>
        </g>
      ))}
      {rows.map((r, i) => {
        const x = padL + i * bw + bw * 0.15;
        const w = bw * 0.7;
        return (
          <g key={r.date}>
            <rect x={x} y={y(r.opened)} width={w} height={H - padB - y(r.opened)} fill="#3a3430"><title>{`${r.date}: ${r.opened} opened`}</title></rect>
            <rect x={x + w * 0.2} y={y(r.solved + r.failed)} width={w * 0.6} height={y(r.solved) - y(r.solved + r.failed)} fill="#6e1418" />
            <rect x={x + w * 0.2} y={y(r.solved)} width={w * 0.6} height={H - padB - y(r.solved)} fill="#e5484d"><title>{`${r.solved} solved, ${r.failed} wrong`}</title></rect>
            {i % 2 === 0 && <text x={x + w / 2} y={H - 6} textAnchor="middle" fontSize="9" fill="#958e83" fontFamily="monospace">{r.date.slice(5)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export default function Admin() {
  const [o, setO] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/admin/overview')
      .then(setO)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className="relative min-h-dvh pb-24">
      <AppHeader />
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-12 sm:px-10">
        <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">The house</div>
        <h1 className="mt-2 font-display text-5xl">Operations</h1>
        {error && <p className="mt-8 font-type text-sm text-blood-bright">{error}</p>}
        {!o && !error && <p className="flicker mt-10 font-type text-xs uppercase tracking-[0.35em] text-smoke">Counting…</p>}
        {o && (
          <>
            <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
              <Tile label="Detectives" value={o.players.total} sub={`${o.players.new7} new this week`} />
              <Tile label="Active, 7 days" value={o.players.active7} />
              <Tile label="Tonight's case" value={o.players.dailyToday} sub="players" />
              <Tile label="Cases" value={o.cases.solved + o.cases.failed + o.cases.open} sub={`${o.cases.open} open · ${o.cases.solved} solved · ${o.cases.failed} wrong`} />
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
              <div className="rounded-sm border border-ash bg-soot/60 p-5">
                <div className="font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim">Cases per day · last 14 days</div>
                <div className="mt-3"><PerDay rows={o.perDay} /></div>
                <div className="mt-1 flex gap-4 font-type text-[10px] text-smoke">
                  <span><span className="mr-1 inline-block h-2 w-2 bg-[#3a3430]" />opened</span>
                  <span><span className="mr-1 inline-block h-2 w-2 bg-[#e5484d]" />solved</span>
                  <span><span className="mr-1 inline-block h-2 w-2 bg-[#6e1418]" />wrong suspect</span>
                </div>
              </div>
              <div className="rounded-sm border border-ash bg-soot/60 p-5">
                <div className="font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim">Solve rate · last 14 days</div>
                <ul className="mt-4 space-y-3">
                  {o.byDifficulty.map((d) => (
                    <li key={d.difficulty}>
                      <div className="flex justify-between font-type text-xs"><span>{DIFF[d.difficulty]}</span><span className="text-smoke">{d.closed ? `${d.solveRate}% of ${d.closed}` : 'none closed'}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-ash/60"><div className="h-2 rounded-full bg-blood-bright" style={{ width: `${d.solveRate || 0}%` }} /></div>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 font-type text-[11px] text-smoke">{o.cases.squads14} squad cases · {o.cases.demo14} demo cases (no AI key)</div>
              </div>
            </div>

            <div className="mt-10 font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim">
              AI · {o.ai.model} {o.ai.keySet ? '' : <span className="text-blood-bright">· no API key set, demo mode</span>} · last 7 days
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              <Tile label="Cases written" value={o.ai.cases.calls} sub={o.ai.cases.successRate != null ? `${o.ai.cases.successRate}% succeed · ${o.ai.cases.avgAttempts ?? '—'} attempts avg` : null} />
              <Tile label="Case write time" value={ms(o.ai.cases.avgMs)} sub={`p95 ${ms(o.ai.cases.p95Ms)}`} />
              <Tile label="Suspect replies" value={o.ai.replies.calls} sub={o.ai.replies.successRate != null ? `${o.ai.replies.successRate}% succeed` : null} />
              <Tile label="Reply time" value={ms(o.ai.replies.avgMs)} sub={`p95 ${ms(o.ai.replies.p95Ms)}`} />
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-2">
              <div className="rounded-sm border border-ash bg-soot/60 p-5">
                <div className="font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim">Puzzles · hardest first</div>
                <table className="mt-3 w-full font-type text-xs">
                  <thead className="text-smoke">
                    <tr><th className="py-1 text-left font-normal">Puzzle</th><th className="text-right font-normal">Seen</th><th className="text-right font-normal">Solved</th><th className="text-right font-normal">Given up</th></tr>
                  </thead>
                  <tbody>
                    {[...o.puzzles].sort((a, b) => (b.giveUpRate ?? -1) - (a.giveUpRate ?? -1)).map((p) => (
                      <tr key={p.type} className="border-t border-ash/60">
                        <td className="py-1.5">{PUZZLE[p.type] || p.type}</td>
                        <td className="text-right text-smoke">{p.seen}</td>
                        <td className="text-right">{p.solveRate != null ? `${p.solveRate}%` : '—'}</td>
                        <td className={`text-right ${p.giveUpRate >= 50 ? 'text-blood-bright' : ''}`}>{p.giveUpRate != null ? `${p.giveUpRate}%` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rounded-sm border border-ash bg-soot/60 p-5">
                <div className="font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim">Recent AI failures</div>
                {o.errors.length === 0 ? (
                  <p className="mt-3 font-type text-xs text-smoke">None in the last 7 days.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {o.errors.map((e, i) => (
                      <li key={i} className="font-type text-[11px]">
                        <span className="text-smoke">{new Date(e.at).toLocaleString('en-IN')} · {e.kind}</span>
                        <div className="text-paper-dim">{e.error}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
