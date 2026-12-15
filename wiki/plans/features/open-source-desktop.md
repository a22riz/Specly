# Open source, single-user, desktop app

Status: in progress (2026-12-14) · Owner: Developer · Approved in project thread 2026-12-14.

## Intent

Make Specly something a non-technical person can download and run on their own computer, and that
can be published as open source. Direction from the user: (1) open source, (2) personal use, no
RBAC / multi-user, (3) the easiest possible build — a desktop app that runs the web app behind it.

## Goals

- Open-source readiness: MIT `LICENSE`, README rewritten for install-and-use, `.env.example`.
- Single-user mode: no signup, no email login, no admin dashboard. A local user is created
  automatically on first run. Optional `SPECLY_PASSWORD` env puts a password gate in front of the app
  for people who host it on a server.
- Desktop app: Electron shell that starts the Next.js standalone server on a free `127.0.0.1` port
  and shows it in a window. Data in the OS app-data folder. Installers via electron-builder.
- Docker stays as the secondary path for self-hosters.

## Non-goals

- Code signing / notarization (needs paid certificates; documented as a follow-up).
- Auto-update.
- Removing the `users` table or `user_id` columns: ownership scoping stays (cheap, and keeps the door
  open), only the account UI and admin features go.

## Decisions

- **Electron over Tauri:** Tauri would still need a Node sidecar for the Next server and
  better-sqlite3, so it is more moving parts for no gain here.
- **Local user = oldest existing user** (or a new `local@specly` row on a fresh install). Existing
  multi-user installs keep the first user's projects visible; other users' projects stay in the DB
  but are not shown. `[ASSUMPTION: acceptable — the user said the app is personal from now on]`
- **Password gate** compares `SPECLY_PASSWORD` with a timing-safe hash compare and reuses the
  existing HMAC session cookie. API-key encryption (AES-256-GCM) is unchanged.
- **Secret** stays auto-generated (`secret.key` next to the DB); the desktop app points
  `PRD_DB_PATH` into the OS app-data folder so the key lives there too.

## Units

1. Docs: LICENSE, README, `.env.example`, git-history secret scan (done: only placeholders found;
   history contains third-party `.opencode/` skill files — flag before publishing).
2. Single-user: `lib/auth.ts`, `lib/auth-crypto.ts`, `lib/db.ts`, `app/actions.ts`, `/masuk`
   becomes the optional password page, delete `/daftar`, `/admin`, `components/user-management.tsx`,
   header without account controls, tests updated.
3. Desktop: `desktop/` folder (Electron main process), electron-builder config, npm scripts,
   packaging check on macOS.
4. Docs sync: `docs/architecture.md`, `docs/deployment.md`, `docs/development.md`, `AGENTS.md`,
   compose without mandatory `SPECLY_SECRET`.

## Verification

- `npx tsc --noEmit`, `npx eslint <changed files>`, `npm test`.
- `npm run build` succeeds; app opens straight to the project list with no login.
- With `SPECLY_PASSWORD` set, `/` redirects to `/masuk`, wrong password rejected, right one enters.
- Desktop: packaged app launches, creates DB in app-data, survives restart.
