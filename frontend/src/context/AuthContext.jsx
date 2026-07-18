import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { api, onUnauthorized } from '../api/client.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { notify } = useToast();
  const [token, setToken] = useState(() => localStorage.getItem('iris_token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const hasNotifiedExpiry = useRef(false);

  const logout = useCallback(() => {
    localStorage.removeItem('iris_token');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    onUnauthorized(() => {
      if (hasNotifiedExpiry.current) return;
      hasNotifiedExpiry.current = true;
      logout();
      notify('Your session has expired. Please log in again.', { type: 'error' });
      setTimeout(() => {
        hasNotifiedExpiry.current = false;
      }, 2000);
    });
  }, [logout, notify]);

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { user: me } = await api.get('/auth/me', token);
        if (!cancelled) setUser(me);
      } catch {
        // Token expired or invalid -- clear it rather than looping forever.
        if (!cancelled) {
          localStorage.removeItem('iris_token');
          setToken(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadUser();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback(async (email, password) => {
    const { token: newToken, user: newUser } = await api.post('/auth/login', { email, password });
    localStorage.setItem('iris_token', newToken);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { token: newToken, user: newUser } = await api.post('/auth/register', { name, email, password });
    localStorage.setItem('iris_token', newToken);
    setToken(newToken);
    setUser(newUser);
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
