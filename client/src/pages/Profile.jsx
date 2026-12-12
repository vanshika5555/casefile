import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { rankProgress } from '../lib/ranks.js';
import Avatar from '../components/auth/Avatar.jsx';
import AvatarPicker from '../components/auth/AvatarPicker.jsx';
import Field from '../components/auth/Field.jsx';
import { Loading } from '../components/auth/RequireAuth.jsx';
import AppHeader from '../components/AppHeader.jsx';
import Portrait from '../components/case/Portrait.jsx';
import Badges from '../components/meta/Badges.jsx';
import DetectiveRecord from '../components/profile/DetectiveRecord.jsx';
import HouseSettings from '../components/profile/HouseSettings.jsx';
import InstallApp from '../components/InstallApp.jsx';

const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

function Stat({ label, value, accent }) {
  return (
    <div className="rounded-sm border border-ash bg-soot p-4">
      <div className={`font-display text-4xl ${accent ? 'text-blood-bright' : ''}`}>{value}</div>
      <div className="mt-1 font-type text-[10px] uppercase tracking-[0.25em] text-smoke">{label}</div>
    </div>
  );
}

function EditPanel({ user, onDone }) {
  const { updateProfile } = useAuth();
  const [form, setForm] = useState({ displayName: user.displayName, bio: user.bio || '', avatar: user.avatar });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await updateProfile({ displayName: form.displayName, bio: form.bio, avatar: { variant: form.avatar.variant || 'plain', tint: form.avatar.tint || 'ash', portrait: form.avatar.portrait || null } });
      onDone();
    } catch (err) {
      setErrors(Object.keys(err.fields || {}).length ? err.fields : { _: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4 rounded-sm border border-ash bg-soot p-6">
      <Field label="Name on your badge" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} error={errors.displayName} />
      <label className="block">
        <span className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke">Notes on you ({160 - form.bio.length} left)</span>
        <textarea
          value={form.bio}
          maxLength={160}
          rows={3}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          className="mt-1.5 w-full resize-none rounded-sm border border-ash bg-ink/80 px-3.5 py-3 font-type text-paper outline-none focus:border-blood-bright"
          placeholder="Last seen near the study…"
        />
        {errors.bio && <span className="mt-1 block font-type text-xs text-blood-bright">{errors.bio}</span>}
      </label>
      <AvatarPicker value={form.avatar} onChange={(avatar) => setForm({ ...form, avatar })} />
      {errors._ && <p className="font-type text-sm text-blood-bright">{errors._}</p>}
      <div className="flex gap-3">
        <button disabled={busy} className="rounded-sm border border-blood-bright bg-blood px-5 py-2.5 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood-bright disabled:opacity-60">
          {busy ? 'Saving…' : 'Save'}
        </button>
        <button type="button" onClick={onDone} className="px-3 font-type text-xs uppercase tracking-[0.25em] text-smoke hover:text-paper">
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function Profile() {
  const { username } = useParams();
  const { user: me, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const isMine = !username || username.toLowerCase() === me?.username;

  const [other, setOther] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [recent, setRecent] = useState(null);

  useEffect(() => {
    if (!isMine) return;
    refreshUser();
    api('/cases')
      .then((d) => setRecent(d.cases.slice(0, 4)))
      .catch(() => setRecent([]));
  }, [isMine, refreshUser]);

  useEffect(() => {
    if (isMine) return;
    setOther(null);
    setError('');
    api(`/users/${encodeURIComponent(username)}`)
      .then((d) => setOther(d.user))
      .catch((err) => setError(err.message));
  }, [username, isMine]);

  const user = isMine ? me : other;

  if (error)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <div className="stamp">Missing person</div>
        <p className="font-display text-3xl">{error}</p>
        <Link to="/" className="font-type text-xs uppercase tracking-[0.3em] text-blood-bright">Back to the house</Link>
      </main>
    );
  if (!user) return <Loading label="Pulling the file…" />;

  const { current, next, pct, toGo } = rankProgress(user.stats?.casesSolved);
  const s = user.stats || {};
  const decided = (s.casesSolved || 0) + (s.wrongAccusations || 0);
  const accuracy = decided ? Math.round((s.casesSolved / decided) * 100) : 0;

  const signOut = async (everywhere) => {
    // leave the guarded page first, otherwise the guard bounces us to /login
    navigate('/', { replace: true });
    await logout(everywhere);
  };

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="lamp flicker pointer-events-none absolute inset-x-0 -top-10 h-[70vh]" />
      <div className="vignette pointer-events-none fixed inset-0" />

      <AppHeader />

      <div className="relative z-10 mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:px-10 lg:grid-cols-[320px_1fr]">
        {/* the polaroid */}
        <aside>
          <div className="relative rotate-[-2deg] bg-paper p-3 pb-5 shadow-[0_30px_60px_rgba(0,0,0,0.6)]">
            <Avatar avatar={user.avatar} eyes className="block aspect-[5/6] w-full" />
            <div className="mt-3 text-center font-type text-sm font-bold uppercase tracking-[0.2em] text-ink">{user.displayName}</div>
            <div className="text-center font-type text-xs text-ink/60">@{user.username}</div>
            <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-blood-bright shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
          </div>
          <div className="stamp jitter mx-auto mt-8 w-fit">{current.name}</div>
        </aside>

        {/* the dossier */}
        <section>
          <div className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">Personnel file</div>
          <h1 className="mt-2 font-display text-5xl sm:text-6xl">
            <span className="glitch" data-text={user.displayName}>{user.displayName}</span>
          </h1>
          <p className="mt-3 max-w-xl font-type text-paper-dim">{user.bio || (isMine ? 'No notes on you yet. Keep it that way, or add some.' : 'No notes on this detective.')}</p>
          <p className="mt-2 font-type text-xs uppercase tracking-[0.25em] text-smoke">Entered the house · {fmtDate(user.createdAt)}</p>
          {!isMine && (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {me ? (
                <button
                  onClick={async () => {
                    const was = other.followedByMe;
                    setOther((o) => ({ ...o, followedByMe: !was, followers: (o.followers || 0) + (was ? -1 : 1) }));
                    try {
                      await api(`/users/${encodeURIComponent(username)}/follow`, { method: was ? 'DELETE' : 'POST' });
                    } catch {
                      setOther((o) => ({ ...o, followedByMe: was, followers: (o.followers || 0) + (was ? 1 : -1) }));
                    }
                  }}
                  className={`rounded-sm border px-5 py-2.5 font-type text-xs uppercase tracking-[0.25em] transition ${user.followedByMe ? 'border-ash text-paper-dim hover:border-blood-bright hover:text-blood-bright' : 'border-blood-bright bg-blood text-paper hover:bg-blood-bright'}`}
                >
                  {user.followedByMe ? 'Following' : 'Follow'}
                </button>
              ) : (
                <Link to="/signup" className="font-type text-xs uppercase tracking-[0.25em] text-blood-bright hover:underline">Sign up to follow</Link>
              )}
              <span className="font-type text-xs text-smoke">{user.followers || 0} follower{user.followers === 1 ? '' : 's'} · following {user.followingCount || 0}</span>
            </div>
          )}

          {isMine && !editing && (
            <button onClick={() => setEditing(true)} className="mt-6 rounded-sm border border-ash px-4 py-2 font-type text-xs uppercase tracking-[0.25em] text-paper-dim hover:border-blood-bright hover:text-paper">
              Edit file
            </button>
          )}
          {isMine && editing && (
            <div className="mt-6 max-w-xl">
              <EditPanel user={user} onDone={() => setEditing(false)} />
            </div>
          )}

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Cases opened" value={s.casesPlayed ?? 0} />
            <Stat label="Killers caught" value={s.casesSolved ?? 0} accent />
            <Stat label="Wrong accusations" value={s.wrongAccusations ?? 0} />
            <Stat label="Accuracy" value={`${accuracy}%`} />
            <Stat label="Total score" value={s.totalScore ?? 0} accent />
            <Stat label="Best streak" value={s.bestStreak ?? 0} />
          </div>

          <div className="mt-8 rounded-sm border border-ash bg-soot p-5">
            <div className="flex items-baseline justify-between font-type text-xs uppercase tracking-[0.25em]">
              <span className="text-paper">{current.name}</span>
              <span className="text-smoke">{next ? `${toGo} more to ${next.name}` : 'Highest rank'}</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-ash">
              <div className="h-full rounded-full bg-blood-bright shadow-[0_0_12px_rgba(196,20,31,0.7)]" style={{ width: `${Math.max(pct, 2)}%` }} />
            </div>
          </div>

          {isMine && (
            <div className="mt-8 empty:hidden">
              <InstallApp />
            </div>
          )}

          {isMine && (
            <div className="mt-8">
              <HouseSettings />
            </div>
          )}

          <div className="mt-8">
            <DetectiveRecord username={user.username} />
          </div>

          <div className="mt-8">
            <Badges achievements={user.achievements} />
          </div>

          <div className="mt-8 rounded-sm border border-ash bg-soot p-6">
            <div className="flex items-center justify-between">
              <div className="font-type text-xs uppercase tracking-[0.3em] text-smoke">Case history</div>
              {isMine && (
                <Link to="/cases" className="font-type text-[11px] uppercase tracking-[0.25em] text-blood-bright hover:underline">
                  All cases →
                </Link>
              )}
            </div>
            {!isMine || (recent && recent.length === 0) ? (
              <p className="mt-3 font-display text-2xl text-paper-dim">No cases yet.</p>
            ) : !recent ? (
              <p className="mt-3 font-type text-sm text-smoke">Pulling the files…</p>
            ) : (
              <ul className="mt-4 divide-y divide-ash">
                {recent.map((c) => (
                  <li key={c.id}>
                    <Link to={`/case/${c.id}`} className="flex items-center gap-4 py-3 hover:text-blood-bright">
                      <Portrait id={c.victim.portraitId} name={c.victim.name} dead className="h-14 w-11 shrink-0 rounded-sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-lg">{c.title}</div>
                        <div className="font-type text-[11px] text-smoke">Case #{c.number} · {c.victim.name}</div>
                      </div>
                      <span className="font-type text-[10px] uppercase tracking-[0.2em] text-brass">{c.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {isMine && (
            <div className="mt-8 flex flex-wrap gap-6">
              <button onClick={() => signOut(false)} className="font-type text-[11px] uppercase tracking-[0.25em] text-paper-dim underline-offset-4 hover:text-paper hover:underline">
                Leave the house
              </button>
              <button onClick={() => signOut(true)} className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke underline-offset-4 hover:text-blood-bright hover:underline">
                Sign out on every device
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
