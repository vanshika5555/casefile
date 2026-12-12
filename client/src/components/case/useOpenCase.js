import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

/** POST /cases (with a difficulty), show the overlay while it writes, then go to the new file */
export default function useOpenCase() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const openCase = useCallback(async (difficulty = 'normal', theme = '') => {
    if (generating) return;
    setError('');
    setGenerating(true);
    try {
      const { case: c } = await api('/cases', { method: 'POST', body: theme.trim() ? { difficulty, theme: theme.trim() } : { difficulty } });
      refreshUser();
      navigate(`/case/${c.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }, [generating, navigate, refreshUser]);

  return { openCase, generating, error };
}
