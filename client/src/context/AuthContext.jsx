import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, refreshSession, setAccessToken, setOnAuthLost } from '../lib/api.js';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | authed | guest

  useEffect(() => {
    setOnAuthLost(() => {
      setUser(null);
      setStatus('guest');
    });
    // restore the session from the refresh cookie
    refreshSession()
      .then((d) => {
        setUser(d.user);
        setStatus('authed');
      })
      .catch(() => setStatus('guest'));
  }, []);

  const signIn = useCallback((d) => {
    setAccessToken(d.accessToken);
    setUser(d.user);
    setStatus('authed');
    return d.user;
  }, []);

  const login = useCallback(
    async (identifier, password) => signIn(await api('/auth/login', { method: 'POST', body: { identifier, password }, auth: false })),
    [signIn]
  );

  const register = useCallback(
    async (form) => signIn(await api('/auth/register', { method: 'POST', body: form, auth: false })),
    [signIn]
  );

  const playAsGuest = useCallback(async () => signIn(await api('/auth/guest', { method: 'POST', auth: false })), [signIn]);

  /** a guest keeps their cases by giving the account a real name, email and password */
  const claim = useCallback(async (form) => signIn(await api('/auth/claim', { method: 'POST', body: form })), [signIn]);

  const logout = useCallback(async (everywhere = false) => {
    try {
      await api(everywhere ? '/auth/logout-all' : '/auth/logout', { method: 'POST', auth: everywhere });
    } catch {
      /* signing out locally regardless */
    }
    setAccessToken(null);
    setUser(null);
    setStatus('guest');
  }, []);

  const updateProfile = useCallback(async (patch) => {
    const d = await api('/users/me', { method: 'PATCH', body: patch });
    setUser(d.user);
    return d.user;
  }, []);

  /** re-read the account (stats change as cases are played) */
  const refreshUser = useCallback(async () => {
    try {
      const d = await api('/auth/me');
      setUser(d.user);
      return d.user;
    } catch {
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({ user, status, isAuthed: status === 'authed', isGuest: !!user?.guest, login, register, playAsGuest, claim, logout, updateProfile, refreshUser }),
    [user, status, login, register, playAsGuest, claim, logout, updateProfile, refreshUser]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
