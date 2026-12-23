# Specly Log

Append durable project-context changes here. Git owns routine implementation history. Use headings like
`## YYYY-MM-DD type | title`.

Log import events, planning direction changes, codebase sync summaries after unplanned work, validation
results that affect plans or roadmap, source-context changes, and important decisions discovered during
implementation. Do not log routine commits, every code edit, every test run, formatting, or minor
refactors. If this file becomes hard to scan, summarize older entries into `log-archive.md`.

## 2026-11-19 bootstrap | import existing repo into project wiki

- Mode: `import_existing`. Target root: repo root (single Next.js package, no workspace signals).
- Git result: preserved existing repository (117 commits, clean tree at import, HEAD `8eb0b55`).
- Lifecycle: internal tool in active use (multi-user internal team, Docker/K8s deploy docs) → post-MVP;
  no `plans/mvp/`.
- Decision (user): wiki coexists with `docs/`. `docs/` stays the canonical technical reference,
  `docs/superpowers/` is the archive of 8 completed spec/plan pairs, new plans go in `wiki/plans/`.
- Decision (user): automation policy auto-commits docs-only wiki changes; code commits, pushes,
  installs, and long commands still ask.
- Source briefs: generated `sources/prd.md` and `sources/design-brief.md`. Skipped technical brief and
  `Architecture.md` (covered by `docs/architecture.md`) and marketing brief (internal tool).
- Contradiction found: `design-system/specly/MASTER.md` (fuchsia/orange, Rubik + Nunito Sans,
  "Subscription Box Service" category) does not match the shipped UI (`app/globals.css`: slate/blue,
  Plus Jakarta Sans, dark mode). Recorded in the design brief; unresolved.
- Staleness found: `docs/superpowers/README.md` lists 7 features but omits the shipped
  Elephant/Goldfish UI pair (spec + plan dated 2026-11-13). Commit `8eb0b55` (loading animations)
  shipped without a spec/plan.

## 2026-12-14 cleanup | codebase tidy

- Decision (user): `.opencode/skills/` (742 files) is local tooling, not app code: untracked with
  `git rm --cached` and gitignored; files stay on disk.
- Decision: `app/globals.css` is the design source of truth; `design-system/specly/MASTER.md` rewritten
  to match the shipped UI. Resolves the 2026-11-19 contradiction.
- Removed unused files: 5 Next template SVGs in `public/` (kept `public/.gitkeep`, the Dockerfile copies
  `public/`), and `components/ui/{select,separator,tabs,tooltip}.tsx` (never imported).
- Added `npm test` (runs all 15 suites); AGENTS.md Verify now uses it. `@types/better-sqlite3` moved to
  devDependencies. Docs synced: Next 16.4.6 in `docs/architecture.md`, Elephant/Goldfish row in
  `docs/superpowers/README.md`.

## 2026-12-14 — Open source, single-user, desktop app

- Direction change (user decision): Specly goes open source (MIT), personal use only (no RBAC, no
  accounts), and ships as an Electron desktop app. Plan: [plans/features/open-source-desktop.md](plans/features/open-source-desktop.md).
- Auth replaced: signup/login/admin removed; `getLocalUser()` owns everything; optional
  `SPECLY_PASSWORD` gate for hosted installs. `SPECLY_SECRET` now optional in compose.
- Found and fixed: the standalone build traced `data/` (local DB + `secret.key`) into
  `.next/standalone`; `outputFileTracingExcludes` now drops it. Docker images were unaffected
  (`.dockerignore` already excluded `data`).
- Git history scan: no real secrets, only placeholders. History does contain third-party
  `.opencode/` skill files; check their licenses or start a fresh history before publishing.

## 2026-12-15: PRD writing quality (anti-slop prompts)

- Prompt audit and fix: [plans/features/prd-writing-quality.md](plans/features/prd-writing-quality.md).
  Section, refine, and review prompts now share `WRITING_RULES` (no preamble/recap, must/must not,
  banned untestable adjectives and inflated words, no em dashes, no decorative bold).
- Decision: a number the user did not give is allowed only as a tagged `[ASSUMPTION: ...]`.
- User Stories no longer carry Gherkin (Acceptance Scenarios own it) and get P1/P2/P3 priority;
  FRs no longer carry data notes (Key Entities owns them).

## 2026-12-23: PRD scope follows the plan's scale

- `SCOPE_RULES` added to plan, section, refine, and review prompts: requirement ceilings per scale and
  no unrequested enterprise concerns. See [plans/features/prd-writing-quality.md](plans/features/prd-writing-quality.md) unit 2.

## 2026-12-23: npx is the way users run Specly

- Direction change (user decision): `npx` instead of desktop installers. Plan:
  [plans/features/npx-distribution.md](plans/features/npx-distribution.md). 
- The user could not sign up on npmjs and approved GitHub Releases instead (2026-12-23). The command names
  the version, because npx caches by address.
- Fixed: a build without an existing database could fail, because parallel build workers ran the same
  migration. `lib/db.ts` now uses an in-memory database during `next build`.
