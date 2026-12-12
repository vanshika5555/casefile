import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router';
import { Loading } from './components/auth/RequireAuth.jsx';
import OfflineBanner from './components/OfflineBanner.jsx';
import RequireAuth from './components/auth/RequireAuth.jsx';

// every page loads on demand, so a visit downloads only what it shows (the landing's GSAP never reaches the game)
const Landing = lazy(() => import('./pages/Landing.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Signup = lazy(() => import('./pages/Signup.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Cases = lazy(() => import('./pages/Cases.jsx'));
const CaseFile = lazy(() => import('./pages/CaseFile.jsx'));
const Interrogation = lazy(() => import('./pages/Interrogation.jsx'));
const Reveal = lazy(() => import('./pages/Reveal.jsx'));
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'));
const Training = lazy(() => import('./pages/Training.jsx'));
const HowItWorks = lazy(() => import('./pages/HowItWorks.jsx'));
const JoinSquad = lazy(() => import('./pages/JoinSquad.jsx'));
const ShareResult = lazy(() => import('./pages/ShareResult.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

export default function App() {
  return (
    <div className="grain relative min-h-dvh overflow-x-hidden">
      <OfflineBanner />
      <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <Profile />
            </RequireAuth>
          }
        />
        <Route
          path="/cases"
          element={
            <RequireAuth>
              <Cases />
            </RequireAuth>
          }
        />
        <Route
          path="/case/:id"
          element={
            <RequireAuth>
              <CaseFile />
            </RequireAuth>
          }
        />
        <Route
          path="/case/:id/suspect/:sid"
          element={
            <RequireAuth>
              <Interrogation />
            </RequireAuth>
          }
        />
        <Route
          path="/case/:id/reveal"
          element={
            <RequireAuth>
              <Reveal />
            </RequireAuth>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <RequireAuth>
              <Leaderboard />
            </RequireAuth>
          }
        />
        <Route
          path="/join/:code"
          element={
            <RequireAuth>
              <JoinSquad />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <Admin />
            </RequireAuth>
          }
        />
        <Route path="/training" element={<Training />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/r/:id" element={<ShareResult />} />
        <Route path="/u/:username" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </div>
  );
}
