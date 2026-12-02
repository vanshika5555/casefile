import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';

export function Loading({ label = 'Checking the guest book…' }) {
  return (
    <div className="flex min-h-dvh items-center justify-center font-type text-xs uppercase tracking-[0.35em] text-smoke">
      <span className="flicker">{label}</span>
    </div>
  );
}

export default function RequireAuth({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Loading />;
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
