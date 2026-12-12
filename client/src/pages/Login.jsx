import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import GuestButton from '../components/auth/GuestButton.jsx';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import Field from '../components/auth/Field.jsx';

export default function Login() {
  const { login, isAuthed, isGuest } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dest = location.state?.from || '/profile';
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthed && !isGuest) return <Navigate to={dest} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      await login(form.identifier, form.password);
      navigate(dest, { replace: true });
    } catch (err) {
      setErrors(err.fields || {});
      if (!Object.keys(err.fields || {}).length) setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Return to the house"
      subtitle="The door is unlocked. It always is, for you."
      footer={
        <>
          New here?{' '}
          <Link to="/signup" className="text-blood-bright underline-offset-4 hover:underline">
            Sign the guest book
          </Link>
          {!isGuest && (
            <span className="mt-3 block">
              Just looking? <GuestButton className="text-paper underline-offset-4 hover:underline">Play as a guest</GuestButton>
            </span>
          )}
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email or handle" value={form.identifier} onChange={set('identifier')} error={errors.identifier} autoComplete="username" placeholder="nightowl_13" required />
        <Field label="Password" type="password" value={form.password} onChange={set('password')} error={errors.password} autoComplete="current-password" required />

        {formError && <p className="font-type text-sm text-blood-bright">{formError}</p>}

        <button
          disabled={busy}
          className="mt-2 w-full rounded-sm border border-blood-bright bg-blood py-3.5 font-type uppercase tracking-[0.25em] text-paper shadow-[0_0_30px_rgba(196,20,31,0.3)] transition hover:bg-blood-bright disabled:opacity-60"
        >
          {busy ? 'Opening the door…' : 'Enter'}
        </button>
      </form>
    </AuthLayout>
  );
}
