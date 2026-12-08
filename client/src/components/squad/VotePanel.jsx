import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Portrait from '../case/Portrait.jsx';

export function majorityOf(votes = {}) {
  const tally = {};
  Object.values(votes).forEach((s) => (tally[s] = (tally[s] || 0) + 1));
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  return top.length && (top.length === 1 || top[0][1] > top[1][1]) ? top[0][0] : null;
}

export default function VotePanel({ c, setC }) {
  const { user } = useAuth();
  const votes = c.votes || {};
  const mine = votes[user?.id];
  const members = c.squadMembers || [];
  const closed = c.status !== 'open';

  const cast = async (suspectId) => {
    const next = mine === suspectId ? null : suspectId;
    setC((prev) => {
      const v = { ...prev.votes };
      if (next) v[user.id] = next;
      else delete v[user.id];
      return { ...prev, votes: v };
    });
    api(`/cases/${c.id}/vote`, { method: 'POST', body: { suspectId: next } }).catch(() => {});
  };

  return (
    <div className="rounded-sm border border-blood-bright/40 bg-[#140b0b] p-5">
      <div className="flex items-center justify-between">
        <div className="font-type text-xs uppercase tracking-[0.3em] text-blood-bright">Squad vote</div>
        <span className="font-type text-[11px] text-smoke">{Object.keys(votes).length} / {members.length} voted</span>
      </div>
      <ul className="mt-4 space-y-2">
        {c.suspects.map((s) => {
          const voters = members.filter((m) => votes[m.id] === s.id);
          return (
            <li key={s.id}>
              <button
                onClick={() => !closed && cast(s.id)}
                disabled={closed}
                className={`flex w-full items-center gap-3 rounded-sm border p-2 text-left transition ${mine === s.id ? 'border-blood-bright bg-blood/25' : 'border-ash hover:border-paper-dim'}`}
              >
                <Portrait id={s.portraitId} name={s.name} gender={s.gender} className="h-10 w-8 shrink-0 rounded-sm" />
                <span className="min-w-0 flex-1 truncate font-display text-lg">{s.name}</span>
                <span className="flex gap-1">
                  {voters.map((v) => (
                    <span key={v.id} title={v.displayName} className="rounded-full bg-blood px-1.5 py-0.5 font-type text-[9px] uppercase text-paper">{v.username.slice(0, 3)}</span>
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 font-type text-[11px] text-smoke">{c.isHost ? 'The squad votes. You make the call.' : 'Tap a suspect to vote. The host names the killer.'}</p>
    </div>
  );
}
