# PRD writing quality (anti-slop prompts)

Status: unit 1 shipped (d6bf861); unit 2 done, awaiting commit · Opened: 2026-12-15 · Scope: `lib/prompts.ts`, `lib/plan.ts`
(`planText` wording only), `tests/prompts.test.mjs`.

## Intent

The owner asked for a review of the prompts that generate the PRD so the output is high quality and
free of AI slop. The section, refine, and review prompts had rules for consistency and no-invention,
but nothing about how the prose itself reads. The only anti-slop rules lived in the exported
`AGENTS.md` template (`lib/render.ts`), i.e. for the coding agent, not for the PRD writer.

## Findings (prompt audit)

1. No writing rules for PRD content: nothing against preambles, recaps, buzzwords, hedging, bold
   decoration, em dashes, or untestable adjectives ("fast", "user-friendly", "secure").
2. Measurability conflict: NFR and Success Criteria ask for metrics, but the global rule forbids
   inventing numbers. The model either invented untagged numbers or fell back to vague wording.
3. Duplication across sections: User Stories carried Gherkin scenarios and Acceptance Scenarios
   repeated them; Functional Requirements carried "Data to store" notes that Key Entities owns.
4. Contradiction: the User Stories prompt said "ask about edge cases" while the section prompt says
   "do not ask questions".
5. The Glossary prompt said "terms that appear in the conversation", but section drafting never sees
   the conversation; it sees the plan.
6. The prompts themselves were dense with em dashes, which models mirror into output.
7. The review pass had no rubric item for vague or padded writing, so slop survived review.
8. Discovery chat (`say`) had no guard against chatbot openers and praise.

## Changes

- New `WRITING_RULES` block injected into the section, refine, and review prompts: start with
  content, `must`/`must not` only, actor + observable result, banned untestable adjectives unless a
  checkable condition follows, banned inflated vocabulary, no em dashes, no decorative bold or emoji,
  one idea per bullet, no cross-section restating, no hedging outside the tags.
- Numbers: a number the user did not give is allowed only as a tagged `[ASSUMPTION: ...]`. This
  replaces the silent conflict between "measurable" and "never invent numbers".
- Section prompts tightened: Goals as observable outcomes, Non-Goals with reasons; stories get a
  priority (P1/P2/P3) and no Gherkin (Acceptance Scenarios own it); FRs as one "must" sentence each,
  no data notes; Edge Cases as an ID'd table with concrete outcomes (no "handle gracefully");
  NFRs and Success Criteria with thresholds, tagged when assumed; Glossary sourced from the plan.
- Review: rubric item 5 (specific and testable); Tier 2 may strip a filler sentence that states no
  fact, rule, or decision, citing "Writing rules".
- Discovery `say`: no opener, praise, or closing offer; lead with the recap.
- Em dashes removed from prompt text and from `planText` labels.

## Non-goals

No new dependency, no post-processing filter on saved content, no change to the flow, routes, or data
model. No real generation run without the owner's go-ahead (it spends their API tokens).

## Verification

- `npx tsc --noEmit`, `npx eslint lib/prompts.ts lib/plan.ts tests/prompts.test.mjs`, `npm test`.
- `tests/prompts.test.mjs` asserts the writing rules reach the section, refine, and review prompts,
  and that no prompt contains an em dash.
- Sample run done 2026-12-15 (Kasir Warung Kopi): 40% fewer words, 0 em dashes, 0 decorative bold.

## Unit 2: scope sized to the plan's scale (owner follow-up, 2026-12-23)

The unit 1 sample run (Kasir Warung Kopi, 2 cashiers, one outlet) still produced 26 NFRs including
encryption at rest and 12-month retention. The cause was upstream: nothing tied the number or kind of
requirements to the plan's `scale`.

- New `SCOPE_RULES` block in the plan, section, refine, and review prompts: every requirement traces to
  the description, a chosen decision, a Playbook must-have, or a Playbook industry concern that fits the
  scale; enterprise concerns (extra encryption, SSO, audit logs, retention policies, multi-tenant,
  scaling, SLAs, DR) only when asked or when the scale is business; ceilings per scale (personal 12 FR /
  5 NFR, small team 25 / 8, business 40 / 12); unclear scale counts as small team.
- Plan prompt: pick `scale` from what the user said, not how ambitious the idea sounds; outline briefs
  obey the scope rules; no em dashes in plan text.
- Review: scope creep is a finding ("medium", "high" when it adds a whole subsystem).

Verification: tsc, eslint, `npm test` 15/15; new assertions in `tests/prompts.test.mjs`. Sample run
(plan + Goals, FR, NFR, Constraints, same idea): scale "small team", 24 FRs, 8 NFRs (was 26), no
encryption-at-rest or long retention, no em dashes.
