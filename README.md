# CASEFILE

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

## Getting started

```bash
nvm use                       # Node 22
npm install                   # installs client + server workspaces
cp server/.env.example server/.env   # add MONGO_URI
npm run dev                   # api :5000 + web :5173
```

Open http://localhost:5173. The footer shows live API / DB / socket status.

## Project layout

```
casefile/
├─ client/            React app (Vite)
│  └─ src/{pages,components,lib}
├─ server/            Express + Socket.io API
│  └─ src/{config,routes,middleware}
└─ package.json       npm workspaces + dev runner
```

## Roadmap

- [x] **Phase 0**: repo, client/server skeleton, health check, live socket, landing page
- [ ] **Phase 1**: auth (JWT + refresh cookies), player profiles
- [ ] **Phase 2**: AI case generator and the truth file
- [ ] **Phase 3**: interrogation room (suspect chat)
- [ ] **Phase 4**: evidence board, notes, accusation and scoring
- [ ] **Phase 5**: AI portraits and voices
- [ ] **Phase 6**: multiplayer rooms (Socket.io + Redis), voting
- [ ] **Phase 7**: leaderboards, ranks, daily case
- [ ] **Phase 8**: mobile app (Expo), deploy
