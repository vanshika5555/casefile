import { Link } from 'react-router';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="stamp">Case closed</div>
      <h1 className="font-display text-5xl font-extrabold">404 — no such file</h1>
      <p className="font-type text-paper-dim">This page left no fingerprints.</p>
      <Link to="/" className="font-type uppercase tracking-[0.2em] text-blood-bright underline underline-offset-8">
        Back to headquarters
      </Link>
    </main>
  );
}
