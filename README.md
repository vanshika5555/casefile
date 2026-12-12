# CASEFILE

[![CI](https://github.com/vanshika5555/casefile/actions/workflows/ci.yml/badge.svg)](https://github.com/vanshika5555/casefile/actions/workflows/ci.yml) · **[Play it live →](https://casefile-i975.onrender.com)**

**Every case is new. Every suspect lies. One of them did it.**

An AI-powered murder-mystery game. Each case is generated fresh by an LLM: victim, scene,
timeline, suspects with motives and secrets, and a sealed **truth file**. You interrogate the
suspects in chat, collect evidence, catch contradictions and accuse the killer. Multiplayer
mode lets friends investigate together and vote.

## Stack

| Layer    | Tech                                                  |
| -------- | ----------------------------------------------------- |
| Client   | React 19, Vite, Tailwind CSS v4, React Router         |
| Server   | Node, Express 5, Socket.io                            |
| Database | MongoDB (Mongoose); Redis for live rooms (later)      |
| AI       | LLM API for case generation and suspect dialogue      |
| Mobile   | React Native / Expo (later)                           |

## Architecture: the truth file

The core design problem is keeping an LLM consistent across a whole investigation.

1. **Generate**: the server asks the model for a structured case (JSON, schema-validated):
   the killer, method, a minute-by-minute timeline, and each suspect's knowledge, alibi and lies.
2. **Seal**: the truth file is stored server-side only. The client never receives it.
3. **Interrogate**: each suspect reply is generated with only *that suspect's* slice of the
   truth and their lying rules, so a character can't know what they shouldn't.
4. **Judge**: the accusation is scored on the server against the truth file.

## Case generation

1. **Seeds**: the server picks an occasion, an era and the weather at random, so cases differ in feel, not just in names.
2. **Write**: Gemini receives the rules of a fair-play mystery, the portrait catalog and the six rooms, and returns one JSON case: victim, briefing, 4–5 suspects (motive, secret, alibi, what they know, what they lie about), 6–8 clues, and the truth file.
3. **Validate and repair**: a zod schema plus story checks (the killer exists, at least 2 genuine clues point to the killer, at least 1 red herring, unique ids). Portraits are auto-fixed for gender, age, duplicates and availability. If a story check fails, the errors go back to the model as a *repair* turn (up to 3 attempts) instead of starting over.
4. **Seal**: the full case is stored with `select: false`. The API only ever returns a projection without motives, secrets, lies, clue targets or the truth file, so even the player's own network tab can't spoil it.
5. Without an `AI_API_KEY`, a hand-written demo case is served so the game is playable in development.

## Interrogation

- Each suspect is played by the model with **only their own slice** of the truth: their personality, alibi, motive, secret, what they know and the lies they tell. Other suspects' secrets and the full truth file are never in their prompt.
- The killer knows they are guilty, never confesses outright, and may slip under heavy pressure. Innocent suspects lie about their *secret*, never about the murder, and crack when it's named precisely or their composure collapses.
- Every reply is structured JSON: `reply`, `stressDelta` (clamped to −10…+30), the indices of `knows` facts revealed and `lies` broken. The server validates the indices, updates composure, and writes earned facts into the detective's **notebook**. The model can't invent notebook entries, because notes are built server-side from the case file.
- Limits: 12 questions per suspect, one question in flight per suspect, and a 90 s hard timeout on every AI call.

## Investigation, accusation and scoring

- **Search**: each room reveals its clues once searched. Clue cards never carry `pointsTo` or `redHerring` until the case is closed.
- **Evidence board**: pin exhibits. Pins are saved with atomic `$set` updates, so rapid clicks never conflict.
- **Accuse**: one suspect plus 1–3 found exhibits. The update is conditional on `status: 'open'`, so a case can only ever be accused once, even with racing requests.
- **Score** (pure function, unit-tested): 1000 for the right killer, +150 per genuine clue cited, −100 per red herring, small penalties past 15 questions or 4 rooms. Wrong killer scores 0. Stats track solves, streaks and total score.
- **Reveal**: only a closed case returns the truth file, every suspect's secret and motive, and each clue's real meaning.

## Puzzle locks

More than half the evidence in every case is locked behind one of fourteen mini-games. Each scales with the case difficulty (Easy → Nightmare: bigger fuse boards, longer tunes, a 4×4 photo puzzle, fainter hidden objects), and each has one hint for −25 points that switches on an assist (outlined fuse path, numbered tiles, a peek at the photographs, a brighter lamp):

| Puzzle | How it works | Verified |
| --- | --- | --- |
| Combination lock | 4-digit code hidden in the case itself (the time the body was found, the year, the victim's age) | server |
| Coded note | Caesar-shifted clue title; turn the cipher wheel until it reads true | server |
| Fingerprint match | whorl prints drawn server-side from seeds; the target gets different ridge noise and rotation, so it must be matched by eye | server |
| Torn photograph | 3×3 sliding puzzle of the room photo (scrambled by legal moves, so always solvable) | client |
| Something in the dark | flashlight hunt for three glints in a pitch-black room | client |
| The fuse box | rotate circuit tiles until current runs terminal to terminal (one guaranteed route, live trace) | client |
| Face-down photographs | memory pairs with the case's own suspect portraits | client |
| Tapping in the wall | a word blinked and beeped in Morse; decode it with the torn chart | server |
| The music box | repeat a growing 6-note tune (Simon-style, WebAudio) | client |
| The torn letter | swap torn strips of a letter from the victim back into order | client |
| Left behind | hidden-object search: find the listed items drawn into the room painting, with decoys | client |
| An hour apart | spot the differences between two photographs of the room (3 / 5 / 7 by difficulty) | client |
| The bookcase | pull the right book from a riddle: upside down, counted from a candle, or the thinnest of a colour on a shelf | server |
| The writing desk | inspect a book, photograph, envelope, drawer and painting; a riddle says which one holds the word | server |

Locks are generated deterministically from the case id (seeded RNG), only seeds and answers are stored (≈250 bytes per lock), and the public view never contains an answer or a seed. Wrong answers are rate-limited (12 per minute per lock). Solving earns +40; giving up forces the lock open for −75.

## Staying awake

Render's free plan sleeps after 15 idle minutes. Three things soften that:

- `.github/workflows/uptime.yml` hits `/api/health` and the front page every 10 minutes. It keeps the service warm, and it fails (so GitHub emails the owner) if the site doesn't answer or the database isn't connected.
- `index.html` carries a plain-CSS loading screen that appears before any JavaScript. After 6 seconds it explains the cold start.
- `/api/health` reports the deployed commit (`RENDER_GIT_COMMIT`), so a deploy can be confirmed from the browser.

GitHub pauses scheduled workflows in repositories with no activity for 60 days.

## How it's built

`/how-it-works` is a public, dossier-style tour of the engineering for anyone reviewing the project: an architecture diagram, six "exhibits" (case writer, interrogations, puzzle locks, auth, squads, quality) and live totals from `GET /api/stats`. The totals are anonymous counts cached for a minute, and guests are excluded. It links to this repository and lets a visitor start playing as a guest.

## Play as a guest

One click on the landing, login or signup page (`POST /api/auth/guest`) creates a throwaway account (`guest_xxxxxx`, a random unusable password, a random portrait) and drops the visitor on the case board, so nobody has to fill in a form to try the game. Guests:

- get `GUEST_CASES_PER_DAY` cases a day (default 3) to protect the AI budget;
- stay off both leaderboards;
- are deleted by a Mongo TTL index after 30 days.

A banner offers to keep their progress. `POST /api/auth/claim` gives the same account a real handle, email and password, keeps every case, clears the expiry and reissues the session. Names starting with `guest_` are reserved.

## Replay the night

After the verdict, the truth timeline plays out on a floor plan of the house: each suspect's portrait walks from room to room, the killer wears a red ring, and the victim's room darkens at the moment of death. New cases come with explicit `moves` on each timeline event (who is in which room), which the AI is asked for and the validator filters to real people and rooms. For older cases without them, positions are read from the free-text timeline by a small parser (`client/src/lib/nightReplay.js`). It ignores shared surnames, skips room words used as adjectives ("the cellar key"), carries the subject into pronoun clauses, and puts whoever finds the body in the victim's room. You can play, pause, step or scrub, and the event list stays in sync.

## Training room

`/training` lets anyone, signed in or not, play any of the 15 mini-games at any difficulty with free hints and no score. It's stateless: a puzzle is rebuilt from (type, level, seed) on every request (`GET /api/practice/:type`, `POST /api/practice/:type/check`, `POST /api/practice/:type/hint`), so answers never leave the server and nothing is stored. Best times are kept in the browser. It also serves as the harness used to check every puzzle at phone width.

## Where was everyone?

A logic-grid puzzle: the clock stopped at the scream, and the player must put each suspect in exactly one room from a handful of statements. Grids are 3×3 on Easy, 4×4 on Normal and 5×5 on Nightmare (capped by the number of suspects). A brute-force solver keeps adding statements until exactly one arrangement fits, then drops any statement the others already imply, so every line matters. Above Easy no statement gives a room away outright. The hint inks one suspect's room into the grid.

## Set the scene

When opening a case the player can describe where and when it happens ("a Diwali party in a Rajasthani haveli"), or pick a suggestion. The scene is validated (140 characters, plain words), passed to the model as quoted flavour that it is told never to follow as instructions, and replaces the random occasion and era; the case must still fit the six illustrated rooms. Demo mode ignores it.

## Evidence and deduction

- **Lay evidence on the table.** In an interrogation, show any open exhibit. If it points at that suspect, they are caught: composure drops by at least 20 and they admit the truth behind one of their lies. Evidence that doesn't concern them is waved away. The rule is enforced on the server even if the model forgets it, and it costs one question.
- **How, and why.** After naming the killer, pick the weapon and the real motive from four shuffled options each (+150 for each one right). The options are rebuilt from the case id, so the answer is never sent before the accusation.

## Performance and accessibility

Lighthouse on the production build (login page): **94 performance, 100 accessibility, 100 best practices, 100 SEO**.

- Every page is a lazy route, so the landing page's GSAP and Lenis never load in the game; the first JS download fell from 203 kB to 85 kB gzipped.
- Fonts are self-hosted (`@fontsource`), so there is no render-blocking request to Google and the CSP no longer allows any third-party origin.
- Responses are compressed (`compression`); text colours were lifted to at least 4.5:1 contrast; tap targets are at least 24 px; keyboard focus is always visible; animations respect `prefers-reduced-motion`.
- Signed-out visits no longer log a 401: a refresh with no cookie is answered quietly.
- Link previews: a site-wide Open Graph card (`/og.png`), absolute URLs filled in by the server, and per-result cards on `/r/:id`.

## Detective record

Every profile shows a record computed from that player's closed cases (`GET /api/users/:username/record`): best score, solved ratio, average and fastest solve, a score-per-case chart (solved, daily, wrong suspect), accuracy by difficulty, and how often each kind of puzzle was solved or given up. Charts are plain SVG, no chart library.

## Atmosphere

An optional in-game soundscape, all synthesised with the Web Audio API (no audio files): rain and distant thunder or a slow wind, chosen from the case's weather, a ticking clock, and in interrogations a heartbeat that speeds up as the suspect's composure breaks. It keeps playing across case pages, fades out when you leave them, and remembers your choice.

## The house is not empty

While you investigate, small things happen: the lights stutter, a shadow passes the edge of the screen, a whisper (sometimes naming a suspect), a bloody handprint. Every 35–80 seconds on Nightmare, every 2–4 minutes on Easy; Nightmare may also show a face, once per case. Events never fire during a puzzle, an accusation or while you type, they're pure CSS (no GSAP in the game bundle), have sound when Atmosphere is on, and switch off in Profile → House settings or with reduced motion.

## Sharing a result

Closed cases get a public link, `/r/:id`, with a spoiler-free summary (the killer is never named). The server renders a 1200×630 PNG card with resvg and bundled OFL fonts, and injects Open Graph tags into the page for that link, so it previews properly on WhatsApp, LinkedIn and X. The reveal screen has **Share result** (native share sheet on phones) and **Download card**.

## The red string board

The evidence board has a second view: a cork board with the suspects pinned along the top. Drag the clue cards anywhere (positions are kept per case in the browser), tap a clue's pin and then a suspect to tie red string, tap a string to cut it. Strings are saved on the case (`PUT /api/cases/:id/links`, only found clues and real suspects are kept), shared live in squad mode, and pre-select evidence when you accuse that suspect.

## Difficulty and hunches

| | Easy | Normal | Nightmare |
| --- | --- | --- | --- |
| Suspects | 4 | 4–5 | 5 |
| Questions per suspect | 16 | 12 | 7 |
| Locked exhibits | fewer | ~60% | almost all |
| Free questions / rooms before penalties | 22 / 6 | 15 / 4 | 10 / 3 |
| Score multiplier | ×0.75 | ×1 | ×1.5 |

Hunches (`services/hints.js`) cost −100 each, three per case, escalating: rule out an innocent → where the case-breaking evidence is → expose a red herring. They are computed from the live case state and never name the killer. The daily case is always Normal.

## Operations dashboard

`/admin` (for usernames in `ADMIN_USERNAMES`) shows players (total, new, active, tonight's daily), cases per day for 14 days, solve rate by difficulty, AI health from the last 7 days (calls, success rate, average attempts, average and p95 latency for case writing and suspect replies), puzzles ranked by give-up rate, and recent AI failures. Every AI call writes an `AiLog` row (fire-and-forget, expires after 30 days).

## Friends

Follow any detective from their profile (`POST /api/users/:username/follow`, capped at 500, atomic). Profiles show followers and following, and both leaderboards take `?scope=friends`: you plus everyone you follow, with your rank counted inside that circle.

## Squad mode (multiplayer)

- The host invites up to 3 friends with a 6-character code or link (`POST /api/cases/:id/squad`, `POST /api/squads/join`). Joining is atomic and capped.
- Members get the same access as the owner (`$or: [{owner}, {members}]`), so every existing route (search, puzzles, interrogation, hunches) is shared with no duplication.
- Every change emits a `case:event` to the Socket.io room `case:<id>`; sockets authenticate with the access token in the handshake, and joining a room is checked against the case. Clients show presence, an activity feed, and refetch.
- Members vote; only the host can accuse (403 otherwise). The result is credited to every detective in the squad. Daily cases stay solo.

## Daily case and leaderboards

- One AI case is generated per calendar day (`DAILY_TZ`, default Asia/Kolkata) and stored in `dailycases`. Generation is deduped in-process and tolerant of duplicate-key races.
- Each player gets their own copy (`Case.daily = 'YYYY-MM-DD'`, unique per owner+day), so the existing investigate/accuse flow is reused unchanged. Puzzle locks are seeded from the date, so everyone faces the same puzzles.
- One attempt per player. Ranking: score desc, then earliest accusation.
- Achievements are computed on accusation (`services/achievements.js`) and returned with the result, so the reveal can show them.

## Auth design

- **Access token**: short-lived JWT (15 min), kept in memory on the client and never in localStorage, sent as `Authorization: Bearer`.
- **Refresh token**: 30-day JWT in an `httpOnly`, `SameSite` cookie scoped to `/api/auth`, so JavaScript can't read it.
- **Rotation**: every refresh issues a new token and revokes the old one. Each token is a `Session` row (stored as a SHA-256 hash) in a *family*.
- **Reuse detection**: if a revoked token is presented again, it was stolen and replayed, so the whole family is revoked and the thief and the victim are both signed out.
- **Multi-tab race**: a token revoked less than 10 s ago returns `ROTATED`, and the client retries once with the cookie the other tab just received.
- Passwords are hashed with bcrypt (cost 12). Login compares against a dummy hash for unknown users, so response timing doesn't reveal which accounts exist. Auth routes are rate-limited, and request bodies are validated with zod.

## Getting started

```bash
nvm use                       # Node 22
npm install                   # installs client + server workspaces
cp server/.env.example server/.env   # add MONGO_URI + JWT secrets
npm run dev                   # api :5000 + web :5173
```

Open http://localhost:5173. The footer shows live API / DB / socket status.

## Tests

```bash
npm test                                            # unit tests (no database needed)
TEST_MONGO_URI=mongodb://localhost:27017/x npm test # + API tests against a real MongoDB
```

Built on Node's own test runner (`node:test`) and supertest. 44 tests:

- **Unit:** scoring (every rule, the floor, difficulty multipliers), puzzle locks (deterministic, no answer or seed ever in the public view, every fuse board solvable), hunches (escalate, never name the killer), achievements, case validation, daily keys.
- **API:** refresh-token rotation and replay rejection, privacy between players, the truth file never leaking while a case is open, a full Nightmare game (puzzles, hunch, one accusation only, reveal, stats), the per-difficulty question limit, squad mode (invite code, 4-player cap, shared state, votes, host-only accusation, shared credit), and the daily case (one per player, identical puzzles, ranked board).

GitHub Actions runs everything against a MongoDB 7 service container, then builds the client, on every push.

## Deploy (Render, free)

One web service serves both the API and the built React app, from a single origin, so the refresh cookie stays `SameSite=Lax` and no CORS is needed.

1. Push to GitHub, then go to Render → **New → Blueprint** and pick this repo (it reads `render.yaml`).
2. Fill in `MONGO_URI` (Atlas, with `0.0.0.0/0` allowed) and `AI_API_KEY`. The JWT secrets are generated by Render.
3. Deploy. Build: `npm ci --include=dev && npm run build`. Start: `npm start`. Health check: `/api/health`.

In production, Express serves `client/dist` with immutable caching for hashed assets, an SPA fallback, and a strict Content-Security-Policy.

## Project layout

```
casefile/
├─ client/            React app (Vite)
│  └─ src/{pages,components,context,lib}
├─ server/            Express + Socket.io API
│  └─ src/{config,models,routes,services,middleware,lib}
└─ package.json       npm workspaces + dev runner
```

## Roadmap

- [x] **Phase 0**: repo, client/server skeleton, health check, live socket, landing page
- [x] **Phase 1**: auth (JWT + rotating refresh cookies, reuse detection), detective profiles
- [x] **Phase 2**: AI case generator (Gemini) with validation, self-repair and a sealed truth file; case files with painted portraits
- [x] **Phase 3**: interrogation room: in-character suspects, composure meter, auto-notebook
- [x] **Phase 4**: room search, evidence board, accusation, reveal and scoring
- [x] **Phase 4.5**: 10 puzzle locks: combination lock, cipher wheel, fingerprint match, sliding photo, flashlight hunt, fuse box, memory pairs, morse tapping, music box, torn letter
- [x] **Phase 5**: daily case (same case and puzzles for everyone), nightly and all-time leaderboards, 12 achievements
- [x] **Phase 5.5**: Easy / Normal / Nightmare difficulty, 3 escalating hunches per case
- [x] **Phase 7**: suspect voices (Web Speech synthesis, mood-driven delivery), ask questions out loud (speech recognition), narrated briefing
- [x] **Phase 6**: squad mode: invite codes, shared live case over Socket.io (presence, activity feed, live interrogations), squad vote, host accuses, everyone shares the score
- [x] **Deploy**: single-service Render blueprint
- [x] **Phase 8**: installable app (PWA): manifest, service worker, offline shell, phone tab bar, install prompt
- [ ] **Phase 9**: native wrapper (Capacitor) for the Play Store
