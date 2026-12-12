import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);

// account: { user, client, services } from /auth/me, or null when signed out.
export function AuthProvider({ children }) {
  const [account, setAccount] = useState(undefined); // undefined = still loading

  useEffect(() => {
    setUnauthorizedHandler(() => setAccount(null));
    api('/auth/me')
      .then(setAccount)
      .catch(() => setAccount(null));
  }, []);

  const login = useCallback(async (email, password) => {
    setAccount(await api('/auth/login', { method: 'POST', body: { email, password } }));
  }, []);

  // For invite and reset links: both sign the user in on success.
  const setPassword = useCallback(async (kind, token, password) => {
    const path = kind === 'invite' ? '/auth/accept-invite' : '/auth/reset-password';
    setAccount(await api(path, { method: 'POST', body: { token, password } }));
  }, []);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setAccount(null);
  }, []);

  return (
    <AuthContext.Provider value={{ account, login, logout, setPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
