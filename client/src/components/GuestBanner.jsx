import { Link, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

/** a quiet reminder that a guest's work isn't safe until they keep it */
export default function GuestBanner() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user?.guest || pathname === '/signup') return null;
  return (
    <div className="relative z-30 border-b border-brass/30 bg-[#14110b] px-4 py-2 text-center font-type text-[11px] text-paper-dim">
      You’re playing as a guest. Guest cases vanish after 30 days and stay off the leaderboard.{' '}
      <Link to="/signup" className="whitespace-nowrap text-brass underline-offset-4 hover:underline">
        Keep my progress →
      </Link>
    </div>
  );
}
