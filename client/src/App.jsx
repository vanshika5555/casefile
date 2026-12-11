import { Routes, Route } from 'react-router';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Profile from './pages/Profile.jsx';
import Cases from './pages/Cases.jsx';
import CaseFile from './pages/CaseFile.jsx';
import Interrogation from './pages/Interrogation.jsx';
import Reveal from './pages/Reveal.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import OfflineBanner from './components/OfflineBanner.jsx';
import JoinSquad from './pages/JoinSquad.jsx';
import ShareResult from './pages/ShareResult.jsx';
import NotFound from './pages/NotFound.jsx';
import RequireAuth from './components/auth/RequireAuth.jsx';

export default function App() {
  return (
    <div className="grain relative min-h-dvh overflow-x-hidden">
      <OfflineBanner />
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
        <Route path="/r/:id" element={<ShareResult />} />
        <Route path="/u/:username" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}
