import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../lib/api.js';
import Avatar from '../auth/Avatar.jsx';

function Invite({ c, onClose, setC }) {
  const [code, setCode] = useState(c.squadCode);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const make = async () => {
    try {
      const d = await api(`/cases/${c.id}/squad`, { method: 'POST' });
      setCode(d.code);
      setC((prev) => ({ ...prev, squadCode: d.code, squad: true }));
    } catch (err) {
      setError(err.message);
    }
  };
  useEffect(() => {
    if (!code) make();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const link = code ? `${window.location.origin}/join/${code}` : '';
  const copy = async (what, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  const share = () => navigator.share?.({ title: 'CASEFILE', text: `Help me solve “${c.title}”. Code: ${code}`, url: link }).catch(() => {});

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/90 p-6 backdrop-blur" role="dialog" aria-modal="true" aria-label="Invite friends" onClick={onClose}>
      <div className="w-full max-w-md rounded-sm border border-blood-bright/50 bg-soot p-7 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="font-type text-xs uppercase tracking-[0.3em] text-blood-bright">Squad mode</div>
        <h2 className="mt-2 font-display text-4xl">Call in backup</h2>
        <p className="mt-2 font-type text-sm text-paper-dim">Up to 3 friends can join. You share the rooms, the clues and the suspects. They vote. You name the killer.</p>
        {error && <p className="mt-4 font-type text-sm text-blood-bright">{error}</p>}
        {code && (
          <>
            <button onClick={() => copy('code', code)} className="mt-6 w-full rounded-sm border border-dashed border-paper-dim py-4 font-type text-4xl tracking-[0.4em] text-paper hover:border-paper" aria-label="Copy invite code">
              {code}
            </button>
            <div className="mt-2 h-4 font-type text-[11px] uppercase tracking-[0.25em] text-smoke">{copied === 'code' ? 'Code copied' : copied === 'link' ? 'Link copied' : 'Tap to copy'}</div>
            <div className="mt-4 flex justify-center gap-3">
              <button onClick={() => copy('link', link)} className="rounded-sm border border-ash px-4 py-2 font-type text-xs uppercase tracking-[0.2em] text-paper-dim hover:text-paper">Copy link</button>
              {navigator.share && <button onClick={share} className="rounded-sm border border-blood-bright bg-blood px-4 py-2 font-type text-xs uppercase tracking-[0.2em] text-paper hover:bg-blood-bright">Share</button>}
            </div>
          </>
        )}
        <button onClick={onClose} className="mt-6 font-type text-[11px] uppercase tracking-[0.25em] text-smoke hover:text-paper">Close</button>
      </div>
    </div>
  );
}

export default function SquadBar({ c, setC, online, onLeave }) {
  const [inviting, setInviting] = useState(false);
  const onlineIds = new Set(online.map((u) => u.id));
  const members = c.squadMembers || [];
  const canInvite = c.isHost && !c.daily && c.status === 'open';
  if (!c.squad && !canInvite) return null;

  return (
    <div className="mt-6 flex flex-wrap items-center gap-4 rounded-sm border border-ash bg-soot/70 px-4 py-3">
      <span className="font-type text-[10px] uppercase tracking-[0.3em] text-smoke">{c.squad ? 'Squad' : 'Playing solo'}</span>
      {c.squad && (
        <div className="flex -space-x-2">
          {members.map((m) => (
            <span key={m.id} className="relative" title={`${m.displayName}${m.host ? ' · host' : ''}${onlineIds.has(m.id) ? ' · here now' : ''}`}>
              <Avatar avatar={m.avatar} className={`h-10 w-8 rounded-sm border-2 ${m.host ? 'border-blood-bright' : 'border-ink'}`} />
              <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-ink ${onlineIds.has(m.id) ? 'bg-emerald-400' : 'bg-ash'}`} />
            </span>
          ))}
        </div>
      )}
      {c.squad && <span className="font-type text-[11px] text-smoke">{onlineIds.size} here now</span>}
      <div className="ml-auto flex items-center gap-4">
        {canInvite && (
          <button onClick={() => setInviting(true)} className="rounded-sm border border-blood-bright/70 px-4 py-2 font-type text-[11px] uppercase tracking-[0.25em] text-blood-bright hover:bg-blood hover:text-paper">
            {c.squad ? 'Invite' : '+ Play with friends'}
          </button>
        )}
        {!c.isHost && c.status === 'open' && (
          <button onClick={onLeave} className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke hover:text-paper">Leave squad</button>
        )}
      </div>
      {inviting && createPortal(<Invite c={c} setC={setC} onClose={() => setInviting(false)} />, document.body)}
    </div>
  );
}
