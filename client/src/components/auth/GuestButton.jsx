import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';

/** one click into the house: a throwaway account, straight to the case board */
export default function GuestButton({ className = '', children = 'Play as a guest' }) {
  const { playAsGuest } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true);
    setError('');
    try {
      await playAsGuest();
      navigate('/cases', { replace: true });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };
  return (
    <span className="inline-flex flex-col items-center">
      <button type="button" onClick={go} disabled={busy} className={className}>
        {busy ? 'Opening the door…' : children}
      </button>
      {error && <span className="mt-1 font-type text-xs text-blood-bright">{error}</span>}
    </span>
  );
}
