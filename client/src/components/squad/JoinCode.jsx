import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../../lib/api.js';

export default function JoinCode() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const join = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const d = await api('/squads/join', { method: 'POST', body: { code } });
      navigate(`/case/${d.caseId}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={join} className="flex flex-wrap items-center gap-3">
      <span className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke">Got an invite code?</span>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
        placeholder="ABC123"
        aria-label="Invite code"
        className="w-32 rounded-sm border border-ash bg-ink px-3 py-2 text-center font-type tracking-[0.3em] text-paper outline-none focus:border-blood-bright"
      />
      <button disabled={code.length !== 6 || busy} className="rounded-sm border border-paper-dim px-4 py-2 font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim hover:text-paper disabled:opacity-40">
        {busy ? 'Joining…' : 'Join squad'}
      </button>
      {error && <span className="w-full font-type text-xs text-blood-bright">{error}</span>}
    </form>
  );
}
