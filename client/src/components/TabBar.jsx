import { useEffect } from 'react';
import { NavLink } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './auth/Avatar.jsx';

const Icon = {
  cases: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 7h6l2 2h10v10H3z" /><path d="M3 7V5h6l2 2" /></svg>
  ),
  training: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="10" cy="10" r="6" /><path d="M14.5 14.5 21 21" /></svg>
  ),
  board: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
  ),
};

/** phone-only bottom navigation, like a native app */
export default function TabBar() {
  const { user } = useAuth();
  useEffect(() => {
    document.body.classList.add('has-tabbar');
    return () => document.body.classList.remove('has-tabbar');
  }, []);

  const cls = ({ isActive }) =>
    `flex flex-1 flex-col items-center gap-1 py-2 font-type text-[10px] uppercase tracking-[0.2em] transition ${isActive ? 'text-blood-bright' : 'text-smoke'}`;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-ash bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden" aria-label="Main">
      <NavLink to="/cases" className={cls}>{Icon.cases}Cases</NavLink>
      <NavLink to="/leaderboard" className={cls}>{Icon.board}Board</NavLink>
      <NavLink to="/training" className={cls}>{Icon.training}Train</NavLink>
      <NavLink to="/profile" className={cls}>
        <Avatar avatar={user?.avatar} className="h-6 w-5 rounded-sm border border-ash" />
        Me
      </NavLink>
    </nav>
  );
}
