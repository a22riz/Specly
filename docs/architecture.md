# Architecture

Specly turns a one-line idea into a complete **PRD** for non-IT users, then exports Markdown for a
coding agent. Everything runs locally: Next.js serves the app and the AI routes, and SQLite holds all
state. There is no external database and no background worker.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.4.6 (App Router), React 19.3.0 |
| Styling | Tailwind CSS 4, `@base-ui/react` + shadcn-style `components/ui/`, lucide-react, sonner |
| Data | SQLite via `better-sqlite3` (synchronous, WAL) |
| AI | `@ai-sdk/openai` (`createOpenAI` + `provider.chat`) and the `ai` SDK (`streamText`) |
| Export | `fflate` (`zipSync`) for the ZIP bundle |
| Auth | Single-user; optional `SPECLY_PASSWORD` gate. `node:crypto` only — HMAC session tokens, AES-256-GCM for keys |

Any OpenAI-compatible endpoint works (OpenAI, Ollama, Groq, OpenRouter, vLLM…): the user supplies
Base URL + API key + model per account (**BYOK**).

## Request flow

```
Discovery gate → one-shot plan → 12 sections drafted in parallel → decisions review → refine → review pass → export
```

1. **Discovery** (`app/api/discovery`): a short Indonesian chat, one question per turn (each with a
   recommended option), floored at `DISCOVERY_MIN` (4) and capped at `DISCOVERY_MAX` (8). The route
   buffers each turn; if the model returns `done` before the floor, it is bounced back for one more
   question, so a single answer can never end discovery. Persists every turn. It only helps the user
   describe the idea; it never writes document content.
2. **Plan** (`app/api/prd`, first step): a single call returns a JSON plan — category, industry,
   scale, platform, 3–6 decisions, 3–6 assumptions, a canonical `terminology` (entities, roles,
   glossary), and a one-line brief per section. Reused on re-runs.
3. **Draft** (`app/api/prd`, main step): the 12 sections draft in parallel (`mapLimit`, cap
   `DRAFT_LIMIT = 4`), each grounded in the plan + the chat transcript, streamed as SSE progress, and
   saved as each finishes. Every section and refine prompt carries the plan's canonical terminology
   and the shared consistency rules, so the twelve pieces read as one document.
4. **Decisions review** (`app/api/prd/decisions`): the user can send one instruction to rewrite the
   plan's decisions; the result is merged into the stored plan and persisted.
5. **Refine** (`app/api/prd/refine`): rewrite one saved section per a short instruction.
6. **Review pass** (`app/api/prd/review`): after the draft, one non-streamed call reads the plan + the 12
   sections and routes findings into fixes (saved to sections), escalations (saved as plan decisions),
   and notes (returned only).
7. **Export** (`app/api/export`): on-the-fly download, nothing cached to disk.

## Module map

### `lib/` — logic, no HTTP

- **`lib/prompts.ts` is the single source of truth.** Exports `PACKS` (one `prd` pack), the 12
  `PRD_SECTIONS`, `APP_PLAYBOOK` (category catalog: typical users, entities, features, edge cases,
  industry concerns), and the prompt builders:
  - `buildDiscoveryPrompt` — recommendation-first JSON turn `{ say, question: { text, options }, done }`.
  - `buildPlanPrompt` — one-shot JSON plan.
  - `buildSectionFromPlanPrompt` — one section as English markdown inside a single `<content>` block.
  - `buildRefinePrompt` — rewrite one section per instruction.
  - `buildDecisionsRefinePrompt` — rewrite the plan's decisions per instruction.
  - `buildReviewPrompt` — one review call: the plan + all 12 sections in, one `findings[]` JSON object out.
  - `buildPrdContext` — renders all 12 sections (filled and empty) to ground the agent.

  Adding a PRD section = adding an entry to `PRD_SECTIONS`. No DB migration needed (section keys are
  free-form strings).
- **`lib/plan.ts`** — the `Plan`/`Decision`/`Assumption`/`Terminology` types, `parsePlan` (tolerant: strips fences,
  tries `JSON.parse`, then the first balanced `{ … }` span, else `minimalPlan()`), `mergeDecisions`
  (keeps stored order, replaces by id, appends new), `planText` (renders a plan for prompts).
- **`lib/prd.ts`** — `extractContent` (pulls the one `<content>` body), `conversationText` (transcript),
  `sectionsToWrite` (empty-only unless forced), `hasAnyContent`.
- **`lib/discovery.ts`** — the discovery turn contract: `DiscoveryTurn`, `DISCOVERY_MAX` (8),
  `DISCOVERY_MIN` (4), `needsMoreDiscovery` (the early-`done` backstop), `canAskMore`,
  `parseDiscoveryTurn` (tolerant; a prose reply degrades to `{ say, question: null, done: false }`).
- **`lib/estimate.ts`** — `estimateRemainingMs(done, total, elapsedMs)` for the draft progress line.
- **`lib/review.ts`** — PRD review pass: tolerant findings parser, deterministic verifier, weight
  router, escalation→decision mapping. `parseReview`, `collectIds`, `verifyFix`, `routeFinding`,
  `planReview`, `escalationToDecision`.
- **`lib/concurrency.ts`** — `mapLimit` for the bounded parallel draft.
- **`lib/sse.ts`** — SSE record parser for the PRD stream.
- **`lib/db.ts`** — all SQLite access + schema/migrations (see Data model).
- **`lib/auth-crypto.ts`** — pure `node:crypto`, no deps: timing-safe `passwordMatches` for the
  optional access password, HMAC-signed session tokens (`userId.expiry.sig`, 30 days), AES-256-GCM key encryption
  (`iv:tag:cipher`). Server secret from env `SPECLY_SECRET`, else auto-generated `data/secret.key`.
- **`lib/auth.ts`** — session cookie `specly_session` (httpOnly, sameSite lax, secure in prod) +
  `startSession` / `endSession` / `getSessionUser` / `requireUser` / `passwordRequired`. Without
  `SPECLY_PASSWORD` every request is the local user (`getLocalUser()`); with it, a valid cookie is required.
- **`lib/request-guard.ts`** — `isAllowedRequest`, called by `proxy.ts` on every request: refuses requests
  caused by another site (Sec-Fetch-Site, else Origin), and foreign host names when Specly is bound to
  loopback without a password (DNS rebinding). Answers 403.
- **`lib/render.ts`** — builds Markdown from section rows in `PACKS` order (empty → `_Belum diisi._`).
  `renderBundle` → the single `PRD.md`; `renderAgentOnboarding` → `AGENTS.md` for the target agent;
  `CARA_PAKAI_MD` → the static Indonesian guide for the product owner.
- **`lib/utils.ts`** — the `cn` class-name helper used by `components/ui/`.

### `app/api/` — HTTP routes

All routes return 401 via `getSessionUser()` and scope every query to the signed-in user.

- `discovery` — streaming discovery turn. Body `{ projectId, message? }`; no message fetches question 1.
- `prd` — the one-shot draft. SSE feed (`plan`, `section_start`, `chunk`, `section_done`, `error`,
  `done`). Returns 409 `reason: "discovery" | "content"` unless `force`.
- `prd/refine` — rewrite one section.
- `prd/decisions` — rewrite the plan's decisions, merge, persist.
- `prd/review` — one non-streamed review call; fixes saved to sections, escalations merged into the
  plan as decisions, notes returned only. 409 when no section has content.
- `export` — download. `?file=prd` → `PRD.md`, `?file=onboarding` → `AGENTS.md`, otherwise a ZIP with
  `PRD.md` + `AGENTS.md` + `CARA_PAKAI.md`.
- `health` — liveness/readiness: pings SQLite, returns `{ ok: true, app: "specly" }` (503 on failure). Unauthenticated;
  used by the compose healthcheck.

### `app/` — pages and actions

- `app/page.tsx` — project list (per user).
- `app/projects/[id]/page.tsx` + `editor.tsx` — the document-first editor. Runs the discovery card
  when the project has no content and the gate is not done, then auto-runs the draft. The 12 sections
  and the editable `DecisionPanel` are primary.
- `app/masuk` — password page, only reachable when `SPECLY_PASSWORD` is set (otherwise redirects to `/`).
- `app/error.tsx` — the in-app crash fallback (branded popup with a reset button).
- `app/actions.ts` — server actions (password unlock, AI config, projects, sections, decisions, discovery finish).

### `components/`

`app-header.tsx`, `project-list.tsx`, `decision-panel.tsx`, `settings-dialog.tsx`,
`auth-form.tsx` (password gate), `ai-typing.tsx`, and `components/ui/` primitives.

## Data model

SQLite at `data/prd.sqlite` (override `PRD_DB_PATH`); WAL mode, foreign keys on. Schema lives in
`lib/db.ts` and evolves in place:

| Table | Columns | Notes |
|---|---|---|
| `users` | `id, email, password_hash, role, email_verified, blocked, created_at` | Single-user: the oldest row is the local user (`getLocalUser()`, created as `local@specly` on first run). Role/verification columns are legacy. |
| `ai_config` | `user_id, base_url, api_key, model` | One row per user; `api_key` stored AES-256-GCM encrypted. |
| `projects` | `id, user_id, title, plan_json, discovery_done, created_at, updated_at` | `plan_json` = the serialized `Plan`; `discovery_done` gates the draft. |
| `sections` | `project_id, key, content_md, updated_at` | `key` is a free-form string (`prd.*`); upserted by `(project_id, key)`. |
| `messages` | `id, project_id, role, content, created_at` | One persisted conversation per project, ordered by id. |

Migrations are guarded by `PRAGMA table_info(...)` checks followed by `ALTER TABLE`, so fresh installs
and existing ones converge. The `discovery_done` migration backfills every existing project to done so
legacy projects skip discovery.

## Conventions

- **Language:** conversation with users is **Indonesian** (UI copy, chat, hints); document content
  inside `<content>` blocks is **always English**. Quoted product UI strings stay verbatim.
- **No invention:** prompts forbid inventing implementation details or product facts; unknowns are
  filled with the category default marked `[ASSUMPTION: …]`, keeping `[NEEDS CLARIFICATION: …]` for
  what only the user can decide.
- **Ownership scoping, BYOK:** the app is single-user, but queries still scope by `user_id`: fetch every project through `getOwnedProject(userId, id)` in `lib/db.ts` — the
  single ownership seam; never fetch by id alone and compare in the caller. Pages guard with
  `requireUser()`, API routes with `getSessionUser()` (401 only when the password gate is on).
- **BYOK key stays server-side:** `getAiConfig(userId)` (decrypted key) is for server callers only;
  anything reaching the browser goes through `toAiConfigView` (no key, just `has_key`), and
  `saveAiConfigAction` merges via `mergeAiConfig` so a blank field keeps the stored key.
- **UI:** follows `design-system/specly/MASTER.md`; primitives from `@base-ui/react` + `components/ui/`.
- **Dependencies:** adding one needs strong justification; stdlib or an existing dep first.
