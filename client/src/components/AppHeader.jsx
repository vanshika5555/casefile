import { Link, NavLink, useLocation } from 'react-router';
import TabBar from './TabBar.jsx';
import InstallApp from './InstallApp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './auth/Avatar.jsx';
import GuestBanner from './GuestBanner.jsx';

const linkCls = ({ isActive }) =>
  `font-type text-xs uppercase tracking-[0.25em] transition ${isActive ? 'text-paper' : 'text-smoke hover:text-paper'}`;

export default function AppHeader() {
  const { user, isAuthed } = useAuth();
  const { pathname } = useLocation();
  const tabs = isAuthed && /^\/(cases|leaderboard|profile|training)\/?$/.test(pathname);
  return (
    <>
    <GuestBanner />
    <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between px-6 pt-5 sm:px-10">
      <Link to="/" className="font-sc text-xl tracking-[0.25em]">
        CASE<span className="text-blood-bright">FILE</span>
      </Link>
      {!isAuthed && (
        <nav className="flex items-center gap-4">
          <NavLink to="/how-it-works" className={(a) => `hidden sm:inline ${linkCls(a)}`}>How it’s built</NavLink>
          <NavLink to="/training" className={linkCls}>Training</NavLink>
          <Link to="/signup" className="rounded-sm border border-blood-bright px-3 py-1.5 font-type text-xs uppercase tracking-[0.2em] text-paper hover:bg-blood">Sign up</Link>
        </nav>
      )}
      {isAuthed && (
        <nav className="flex items-center gap-4 sm:gap-6">
          <span className="hidden md:inline"><InstallApp variant="link" /></span>
          <NavLink to="/cases" className={(a) => `hidden sm:inline ${linkCls(a)}`}>
            Cases
          </NavLink>
          <NavLink to="/leaderboard" className={(a) => `hidden sm:inline ${linkCls(a)}`}>
            Leaderboard
          </NavLink>
          <NavLink to="/training" className={(a) => `hidden sm:inline ${linkCls(a)}`}>
            Training
          </NavLink>
          {user?.isAdmin && (
            <NavLink to="/admin" className={(a) => `hidden sm:inline ${linkCls(a)}`}>
              House
            </NavLink>
          )}
          <NavLink to="/profile" className="group flex items-center gap-2">
            <Avatar avatar={user.avatar} className="h-9 w-[30px] rounded-sm border border-ash group-hover:border-blood-bright" />
          </NavLink>
        </nav>
      )}
    </header>
    {tabs && <TabBar />}
    </>
  );
}
