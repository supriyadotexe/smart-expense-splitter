import { useState, useCallback, useMemo, useEffect } from 'react';
import { AuthContext } from './AuthContext';
import * as authApi from '../services/auth';

function getStoredUser() {
  try {
    const stored = localStorage.getItem('billbuddy_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    localStorage.removeItem('billbuddy_user');
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => !!getStoredUser());

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) return;
    authApi.getMe()
      .then(({ data }) => {
        const u = { id: data.user.id, name: data.user.name, email: data.user.email };
        setUser(u);
        localStorage.setItem('billbuddy_user', JSON.stringify(u));
      })
      .catch(() => {
        localStorage.removeItem('billbuddy_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = useCallback((userData) => {
    const u = { id: userData.id || userData._id, name: userData.name, email: userData.email };
    setUser(u);
    localStorage.setItem('billbuddy_user', JSON.stringify(u));
  }, []);

  const signup = useCallback(async ({ name, email, password }) => {
    const { data } = await authApi.signup({ name, email, password });
    handleAuth(data.user);
    return data;
  }, [handleAuth]);

  const login = useCallback(async ({ email, password }) => {
    const { data } = await authApi.login({ email, password });
    handleAuth(data.user);
    return data;
  }, [handleAuth]);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { }
    setUser(null);
    localStorage.removeItem('billbuddy_user');
  }, []);

  const value = useMemo(() => ({ user, loading, signup, login, logout }), [user, loading, signup, login, logout]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
