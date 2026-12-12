import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import Field from '../components/auth/Field.jsx';
import AvatarPicker, { randomPortrait } from '../components/auth/AvatarPicker.jsx';
import GuestButton from '../components/auth/GuestButton.jsx';

export default function Signup() {
  const { register, claim, isAuthed, isGuest } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', displayName: '', email: '', password: '', avatar: { variant: 'plain', tint: 'ash', portrait: randomPortrait() } });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthed && !isGuest) return <Navigate to="/profile" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      const body = { ...form };
      if (!body.displayName.trim()) delete body.displayName;
      if (isGuest) {
        delete body.avatar;
        await claim(body);
      } else await register(body);
      navigate('/profile', { replace: true });
    } catch (err) {
      setErrors(err.fields || {});
      if (!Object.keys(err.fields || {}).length) setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={isGuest ? 'Keep your progress' : 'Sign the guest book'}
      subtitle={isGuest ? 'Put your name in the book. Every case you played as a guest stays yours.' : 'Every detective who enters the house leaves a name. Not all of them leave.'}
      footer={
        isGuest ? null : (
          <>
            Already inside?{' '}
            <Link to="/login" className="text-blood-bright underline-offset-4 hover:underline">
              Return to the house
            </Link>
            <span className="mt-3 block">
              Just looking? <GuestButton className="text-paper underline-offset-4 hover:underline">Play as a guest</GuestButton>
            </span>
          </>
        )
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Detective handle" value={form.username} onChange={set('username')} error={errors.username} hint="3–20 letters, numbers or _" autoComplete="username" placeholder="nightowl_13" required />
        <Field label="Name on your badge (optional)" value={form.displayName} onChange={set('displayName')} error={errors.displayName} placeholder="Inspector Malik" />
        <Field label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" placeholder="you@example.com" required />
        <Field label="Password" type="password" value={form.password} onChange={set('password')} error={errors.password} hint="At least 8 characters" autoComplete="new-password" required />
        {!isGuest && <AvatarPicker value={form.avatar} onChange={(avatar) => setForm({ ...form, avatar })} />}

        {formError && <p className="font-type text-sm text-blood-bright">{formError}</p>}

        <button
          disabled={busy}
          className="mt-2 w-full rounded-sm border border-blood-bright bg-blood py-3.5 font-type uppercase tracking-[0.25em] text-paper shadow-[0_0_30px_rgba(196,20,31,0.3)] transition hover:bg-blood-bright disabled:opacity-60"
        >
          {busy ? 'Writing your name…' : isGuest ? 'Keep my cases' : 'Sign in blood'}
        </button>
      </form>
    </AuthLayout>
  );
}
