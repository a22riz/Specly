# Tinjau PRD in a side panel

Status: in progress (unit 1 committed in 2472fd4) · Opened: 2026-12-14 · Owner choice: option B of three (A: at the end before
export, B: side panel, C: a separate step).

## Intent

The owner disliked both where "Tinjau PRD" sat (a twin of "Buat ulang" at the top of the PRD card,
before decisions and content) and how its result showed (a long block that pushed the decision panel
down, far from the sections it changed). Move the review into a side panel opened from the editor
header, so results can be read next to the sections they touch.

## Scope

- Header gets a "Tinjau PRD" button (only once the PRD has content). It opens the panel; it does not
  start a review by itself.
- The panel holds: what the review does, the token/auto-edit warning (replaces the confirm dialog),
  the start button, the running state, and the result (summary, applied fixes with before/after,
  escalations, notes, undo).
- Each fix and note with a known section key is a button that opens that section card and scrolls to
  it. Escalations link to the decision panel.
- Section cards changed by the latest review carry a small "Dirapikan" badge.
- Wide screens: two columns (content + sticky panel). Narrow screens: the panel stacks above content.
- Wording: the per-section toggle "Review" becomes "Sunting"; the decision panel's "Review" becomes
  "Ubah", so "tinjau/review" means only the Goldfish pass.

## Unit 2: readable AI proposals (owner follow-up, 2026-12-14)

- The button and panel are named "Tinjau AI", so AI review is told apart from the owner's own
  actions (Sunting, Ubah).
- Decisions the review adds (ids `R<n>`) sit under "Usulan dari Tinjau AI" in the decision panel,
  each with an "Usulan AI" badge, apart from the plan's decisions.
- The review prompt asks for owner-facing fields (`issue`, `title`, `question`, `options`,
  `recommended`) in plain Indonesian, plus a short `title`; `escalationToDecision` uses it as the
  label and falls back to the issue cut at a word. Document fields stay English.
- Already-stored R decisions keep their old English labels; a new review writes new ones.

## Non-goals

No change to `/api/prd/review` or the data model.

## Verification

- `npx tsc --noEmit`, `npx eslint` on changed files, `npm test`.
- Browser: open/close panel, keyboard reach, jump links, narrow viewport, light and dark.

## Unit 3: English for common terms (owner follow-up, 2026-12-14)

- Owner rule: a term common in English stays English, the rest is natural Indonesian. "Tinjau AI"
  became "AI Review", "Sunting"/"Ubah" both became "Edit", "Pratinjau" became "Preview", "Unduh"
  became "Download", "Pengaturan AI" became "AI Settings", "Masuk"/"Keluar" became "Login"/"Logout".
- Copy pass with the humanizer skill: fewer dashes, no inflated lines, internal codenames
  (Elephant, Goldfish) removed from the UI, one shared "AI belum diatur" message, and the empty
  section badge reads "Belum diisi" instead of "Perlu keputusan".
- The export guide now points at "Acceptance Scenarios" (the English heading in PRD.md).
- Kept Indonesian: Simpan, Batal, Hapus, Tutup, Kirim, Buat PRD, Buat ulang, Proyek, and the 12
  section titles.

## Unit 4: warn before reviewing a stale PRD (owner follow-up, 2026-12-23)

- Problem seen in a real run: a review raised again the three R decisions the owner had already
  accepted, because the PRD was never rebuilt with them, and duplicated one of them.
- `Plan.draftedWith` (optional, id → chosen) records the decisions a full draft used; the draft
  route saves it when every section was written. No DB migration: it lives in `plan_json`.
- `pendingDecisions(plan)` lists decisions whose current choice the PRD does not reflect yet. Plans
  saved before this field existed count only the review's `R<n>` decisions as pending.
- The AI Review panel shows a warning with a "Buat ulang dulu" button while any decision is pending;
  reviewing anyway stays possible. The decision panel marks pending decisions "Belum diterapkan".

### Verification

- `tests/plan.test.mjs` (or the existing plan suite) covers `pendingDecisions` and that
  `parsePlan` keeps `draftedWith`; tsc, eslint, `npm test`; browser check on the HRIS project.
