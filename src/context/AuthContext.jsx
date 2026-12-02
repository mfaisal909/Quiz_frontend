import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/index.js';
import { TOKEN_KEY } from '../api/client.js';
import { useToast } from './ToastContext.jsx';

const USER_KEY = 'smartquiz_user';
const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  const toast = useToast();

  const persistSession = useCallback((nextToken, nextUser) => {
    if (nextToken) localStorage.setItem(TOKEN_KEY, nextToken);
    else localStorage.removeItem(TOKEN_KEY);
    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    else localStorage.removeItem(USER_KEY);
    setToken(nextToken || null);
    setUser(nextUser || null);
  }, []);

  const logout = useCallback(() => {
    const confirmed = window.confirm('Are you sure you want to sign out?');
    if (!confirmed) return;
    persistSession(null, null);
    toast.success('You have successfully signed out.', { title: 'Goodbye' });
  }, [persistSession]);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response = await authApi.me();
        if (!cancelled) {
          const nextUser = response.data.data.user;
          setUser(nextUser);
          localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
        }
      } catch {
        if (!cancelled) {
          persistSession(null, null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [token, persistSession]);

  useEffect(() => {
    function handleExpired() {
      if (!localStorage.getItem(TOKEN_KEY)) return;
      persistSession(null, null);
      toast.warning('Your session expired. Please sign in again.', { title: 'Signed out' });
    }

    window.addEventListener('smartquiz:auth-expired', handleExpired);
    return () => window.removeEventListener('smartquiz:auth-expired', handleExpired);
  }, [persistSession, toast]);

  const login = useCallback(
    async (credentials) => {
      const response = await authApi.login(credentials);
      const session = response.data.data;
      persistSession(session.token, session.user);
      return session.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const response = await authApi.register(payload);
      const session = response.data.data;
      persistSession(session.token, session.user);
      return session.user;
    },
    [persistSession]
  );

  const refreshUser = useCallback(async () => {
    const response = await authApi.me();
    const nextUser = response.data.data.user;
    setUser(nextUser);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    return nextUser;
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(user),
      isTeacher: user?.role === 'teacher' || user?.role === 'admin',
      isAdmin: user?.role === 'admin',
      isStudent: user?.role === 'student',
      login,
      register,
      logout,
      refreshUser
    }),
    [token, user, loading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}