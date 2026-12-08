import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../lib/api.js';
import { Loading } from '../components/auth/RequireAuth.jsx';

export default function JoinSquad() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const once = useRef(null);

  useEffect(() => {
    if (once.current === code) return;
    once.current = code;
    api('/squads/join', { method: 'POST', body: { code } })
      .then((d) => navigate(`/case/${d.caseId}`, { replace: true }))
      .catch((err) => setError(err.message));
  }, [code, navigate]);

  if (!error) return <Loading label="Finding your squad…" />;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="stamp">No entry</div>
      <p className="max-w-md font-display text-3xl">{error}</p>
      <Link to="/cases" className="font-type text-xs uppercase tracking-[0.3em] text-blood-bright">Back to your cases</Link>
    </main>
  );
}
