import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api.js';
import AppHeader from '../components/AppHeader.jsx';
import GuestButton from '../components/auth/GuestButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const REPO = 'https://github.com/vanshika5555/casefile';

const STACK = ['React 19', 'Vite', 'Tailwind v4', 'React Router 7', 'Node 22', 'Express 5', 'MongoDB · Mongoose', 'Socket.io', 'Zod', 'Gemini', 'JWT + rotating refresh', 'node:test · Supertest', 'Playwright', 'GitHub Actions', 'Render'];

const EXHIBITS = [
  {
    id: 'A',
    title: 'The case writer',
    lede: 'Every case is written fresh by an LLM, then checked like a suspect.',
    points: [
      'A system prompt sets the rules; the user prompt seeds the occasion, era, weather, portraits and the six rooms that have art, or the player’s own scene, quoted as flavour and never followed as instructions.',
      'Gemini returns JSON. A Zod schema checks the shape, then logic checks make sure the case can be solved: the killer is a real suspect, at least two genuine clues point to them, there is a red herring, and ids are unique.',
      'Small faults are repaired in place (unknown rooms, mismatched portraits, impossible timeline moves). Story-breaking ones go back to the model as a repair prompt, up to three attempts. With no API key, a hand-written demo case runs instead.',
      'The truth file is stored with select:false and never leaves the server until the accusation is made.',
    ],
  },
  {
    id: 'B',
    title: 'The interrogation room',
    lede: 'Suspects are role-played by the model, but the server keeps the facts.',
    points: [
      'Each suspect has an alibi, a secret, things they know and lies they tell. Their replies are written by the model inside those limits.',
      'Composure is tracked server-side. Presenting the right exhibit raises stress and breaks the suspect’s first open lie; presenting an irrelevant one barely moves them.',
      'Question budgets scale with difficulty, and every AI call is logged (latency, model, failures) for an admin-only operations page.',
    ],
  },
  {
    id: 'C',
    title: 'Fifteen locks',
    lede: 'Half the evidence sits behind a mini-game. None of the answers reach the browser.',
    points: [
      'Locks are generated from a seeded PRNG (mulberry32) keyed on the case id, so they are stable across reloads and the same for every member of a squad.',
      'Answer-bearing games (codes, ciphers, fingerprints, Morse, desk riddles, bookcase, alibi grid) are checked on the server with rate limits; pure-skill games report completion.',
      'The alibi grid uses a brute-force solver: it adds statements until exactly one arrangement fits, then removes any statement the others imply. A test proves uniqueness on 120 grids.',
      'Every game scales with Easy, Normal and Nightmare, and every game has a hint that helps without giving the answer away.',
    ],
  },
  {
    id: 'D',
    title: 'Who gets in',
    lede: 'Stateless access tokens, careful refresh, and a one-click door for visitors.',
    points: [
      'A 15-minute access JWT lives only in memory. A refresh token in an httpOnly cookie rotates on every use; replaying an old one revokes the whole session family, so a stolen cookie dies the moment either side uses it again.',
      'Passwords are hashed with bcrypt; login compares against a dummy hash for unknown users so timing does not reveal which accounts exist. Auth routes are rate-limited.',
      'Guests get a throwaway account in one click, a smaller daily case allowance, no leaderboard place, and a TTL index that deletes them after 30 days unless they claim the account.',
    ],
  },
  {
    id: 'E',
    title: 'Playing together',
    lede: 'Squads share a case in real time.',
    points: [
      'Socket.io rooms per case broadcast searches, unlocks and votes to everyone in the squad. An invite code lets friends join, and the host’s accusation settles it.',
      'Friends, a daily case everyone plays, and daily and all-time leaderboards (with a friends-only view) sit on top.',
    ],
  },
  {
    id: 'F',
    title: 'Proof',
    lede: 'Treated like a product, not a demo.',
    points: [
      'Unit tests for scoring, puzzles, hints and the night replay; API tests that drive the real Express app against MongoDB. GitHub Actions runs them on every push with a Mongo service container.',
      'Every feature is checked in a real browser with Playwright, including phone widths. Lighthouse on the login page: 94 performance, 100 accessibility, 100 best practices, 100 SEO.',
      'Helmet with a strict CSP, compression, lazy-loaded routes, self-hosted fonts, a service worker so it installs as an app, and Open Graph share cards rendered server-side.',
    ],
  },
];

function Diagram() {
  const box = 'fill-[#14110b] stroke-[#3a3226]';
  return (
    <svg viewBox="0 0 760 330" className="h-auto w-full" role="img" aria-label="Architecture: the React client talks to the Express API over HTTPS and Socket.io; the API uses MongoDB and calls Gemini.">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#c9a45a" />
        </marker>
      </defs>
      <g className="font-type" fontSize="11" fill="#d9ccb2">
        <rect x="10" y="95" width="190" height="140" rx="4" className={box} />
        <text x="105" y="122" textAnchor="middle" fontSize="13" fill="#e5484d">Browser</text>
        <text x="105" y="148" textAnchor="middle">React 19 · Vite</text>
        <text x="105" y="168" textAnchor="middle">Tailwind · Router 7</text>
        <text x="105" y="188" textAnchor="middle">15 puzzle components</text>
        <text x="105" y="208" textAnchor="middle" fill="#958e83">access token in memory</text>

        <rect x="285" y="70" width="200" height="190" rx="4" className={box} />
        <text x="385" y="97" textAnchor="middle" fontSize="13" fill="#e5484d">Express 5 API</text>
        <text x="385" y="123" textAnchor="middle">Zod validation · Helmet CSP</text>
        <text x="385" y="143" textAnchor="middle">JWT auth · rate limits</text>
        <text x="385" y="163" textAnchor="middle">case writer + validator</text>
        <text x="385" y="183" textAnchor="middle">seeded puzzle locks</text>
        <text x="385" y="203" textAnchor="middle">scoring · leaderboards</text>
        <text x="385" y="223" textAnchor="middle">Socket.io squads</text>
        <text x="385" y="243" textAnchor="middle" fill="#958e83">Render · auto-deploy</text>

        <rect x="570" y="40" width="180" height="90" rx="4" className={box} />
        <text x="660" y="67" textAnchor="middle" fontSize="13" fill="#e5484d">Gemini</text>
        <text x="660" y="91" textAnchor="middle">writes cases</text>
        <text x="660" y="109" textAnchor="middle">voices suspects</text>

        <rect x="570" y="200" width="180" height="90" rx="4" className={box} />
        <text x="660" y="227" textAnchor="middle" fontSize="13" fill="#e5484d">MongoDB Atlas</text>
        <text x="660" y="251" textAnchor="middle">users · cases · truth</text>
        <text x="660" y="269" textAnchor="middle">TTL: guests, AI logs</text>

        <line x1="202" y1="145" x2="281" y2="145" stroke="#c9a45a" markerEnd="url(#arr)" markerStart="url(#arr)" />
        <text x="241" y="136" textAnchor="middle" fill="#958e83" fontSize="10">HTTPS</text>
        <line x1="202" y1="190" x2="281" y2="190" stroke="#c9a45a" strokeDasharray="4 3" markerEnd="url(#arr)" markerStart="url(#arr)" />
        <text x="241" y="208" textAnchor="middle" fill="#958e83" fontSize="10">sockets</text>
        <line x1="487" y1="120" x2="566" y2="90" stroke="#c9a45a" markerEnd="url(#arr)" />
        <text x="528" y="95" textAnchor="middle" fill="#958e83" fontSize="10">JSON</text>
        <line x1="487" y1="210" x2="566" y2="240" stroke="#c9a45a" markerEnd="url(#arr)" markerStart="url(#arr)" />
        <text x="528" y="243" textAnchor="middle" fill="#958e83" fontSize="10">Mongoose</text>
      </g>
    </svg>
  );
}

export default function HowItWorks() {
  const { isAuthed } = useAuth();
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api('/stats', { auth: false }).then(setStats).catch(() => {});
  }, []);
  const nums = stats?.live
    ? [
        [stats.cases, 'cases opened'],
        [stats.solved, 'killers caught'],
        [stats.detectives, 'detectives'],
        [stats.puzzles, 'locks picked'],
        [stats.questions, 'AI replies, 30 days'],
      ].filter(([n, l]) => n > 0 || !l.startsWith('AI'))
    : null;

  return (
    <main className="relative min-h-dvh overflow-hidden pb-24">
      <AppHeader />
      <div className="mx-auto max-w-5xl px-6 pt-10 sm:px-10">
        <p className="font-type text-xs uppercase tracking-[0.35em] text-blood-bright">The dossier</p>
        <h1 className="mt-3 font-display text-5xl leading-[0.95] sm:text-7xl">How CASEFILE is built</h1>
        <p className="mt-5 max-w-2xl font-type text-sm leading-relaxed text-paper-dim">
          A full-stack MERN game where an AI writes a new murder for every player, suspects lie under questioning, and half the evidence is locked behind puzzles the browser can’t cheat. Built and maintained by{' '}
          <a href="https://github.com/vanshika5555" className="text-paper underline-offset-4 hover:underline">Vanshika Malik</a>.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={REPO} target="_blank" rel="noreferrer" className="rounded-sm border border-paper-dim px-5 py-2.5 font-type text-xs uppercase tracking-[0.25em] text-paper hover:border-paper">Read the code ↗</a>
          {isAuthed ? (
            <Link to="/cases" className="rounded-sm border border-blood-bright bg-blood px-5 py-2.5 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood-bright">Open a case</Link>
          ) : (
            <GuestButton className="rounded-sm border border-blood-bright bg-blood px-5 py-2.5 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood-bright">Play now, no signup</GuestButton>
          )}
        </div>

        {nums && (
          <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-ash bg-ash sm:grid-flow-col sm:auto-cols-fr">
            {nums.map(([n, label]) => (
              <div key={label} className="bg-ink px-4 py-5">
                <dt className="font-type text-[10px] uppercase tracking-[0.25em] text-smoke">{label}</dt>
                <dd className="mt-1 font-display text-4xl text-paper">{n.toLocaleString('en-IN')}</dd>
              </div>
            ))}
          </dl>
        )}

        <section className="mt-14">
          <h2 className="font-display text-3xl">The floor plan</h2>
          <div className="mt-5 rounded-sm border border-ash bg-soot p-4 sm:p-6">
            <Diagram />
          </div>
        </section>

        <section className="mt-14 space-y-6">
          {EXHIBITS.map((e) => (
            <article key={e.id} className="grid gap-4 rounded-sm border border-ash bg-soot p-6 sm:grid-cols-[7rem_1fr]">
              <div>
                <div className="font-type text-[10px] uppercase tracking-[0.3em] text-smoke">Exhibit</div>
                <div className="font-display text-6xl leading-none text-blood-bright">{e.id}</div>
              </div>
              <div>
                <h3 className="font-display text-3xl">{e.title}</h3>
                <p className="mt-1 font-display text-lg italic text-paper-dim">{e.lede}</p>
                <ul className="mt-4 space-y-2.5">
                  {e.points.map((p, i) => (
                    <li key={i} className="flex gap-3 font-type text-sm leading-relaxed text-paper">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brass" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </section>

        <section className="mt-14">
          <h2 className="font-display text-3xl">On the evidence table</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {STACK.map((s) => (
              <span key={s} className="rounded-full border border-ash px-3 py-1 font-type text-xs text-paper-dim">{s}</span>
            ))}
          </div>
        </section>

        <p className="mt-14 font-type text-xs text-smoke">
          Want to try the puzzles on their own? <Link to="/training" className="text-paper underline-offset-4 hover:underline">The training room →</Link>
        </p>
      </div>
    </main>
  );
}
