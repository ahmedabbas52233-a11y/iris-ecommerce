import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function RequireAuth({ children }) {
  const { token, loading } = useAuth();
  if (loading) return <p className="max-w-6xl mx-auto px-4 py-16 text-center">Loading…</p>;
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="max-w-6xl mx-auto px-4 py-16 text-center">Loading…</p>;
  if (!user || user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}
