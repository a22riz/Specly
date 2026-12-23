import assert from "node:assert";
import { PACK_ORDER, PRD_SECTIONS, buildDiscoveryPrompt, buildPrdContext, buildPlanPrompt, buildSectionFromPlanPrompt, buildRefinePrompt, buildDecisionsRefinePrompt, buildReviewPrompt } from "../lib/prompts.ts";
import { parsePlan } from "../lib/plan.ts";

assert.deepEqual(PACK_ORDER, ["prd"], "single prd pack");
assert.equal(PRD_SECTIONS.length, 12, "12 PRD sections");
assert.deepEqual(PRD_SECTIONS.map((s) => s.key), [
  "prd.overview","prd.goals","prd.stories","prd.acceptance","prd.functional",
  "prd.entities","prd.edgecases","prd.nonfunctional","prd.constraints",
  "prd.glossary","prd.success","prd.dod",
], "section keys and order");

const explore = buildDiscoveryPrompt("Todo", "", 0, 8);
assert.match(explore, /Indonesian/, "explore talks in Indonesian");
assert.match(explore, /do not write/i, "explore never writes content");
assert.equal(explore.includes("<content>"), false, "explore forbids content blocks");
assert.match(explore, /App Playbook/, "explore reasons from the category playbook");
assert.match(explore, /PROPOSE|recommend/i, "explore leads with recommendations");

const dp = buildDiscoveryPrompt("Kasir", "", 0, 8);
assert.match(dp, /JSON/);
assert.match(dp, /"options"/);
assert.match(dp, /"done"/);
assert.match(dp, /rekomendasi/i);
assert.match(dp, /8/);
// Depth floor + coverage checklist: the model must not finish after one question.
assert.match(dp, /at least 4/i, "discovery states a minimum number of questions");
assert.match(dp, /coverage checklist/i, "discovery carries a coverage checklist");
for (const item of [/platform/i, /entit/i, /pric|money|payment|pajak/i, /offline/i, /notif/i, /privac/i]) {
  assert.match(dp, item, `discovery checklist covers ${item}`);
}

const minimalPlanJson = "{}";
const sec = buildSectionFromPlanPrompt(PRD_SECTIONS[0], "Warung", parsePlan(minimalPlanJson), "kasir");
assert.match(sec, /<content>/, "section emits one content block");
assert.match(sec, /ASSUMPTION/, "section fills gaps with labeled assumptions");
assert.match(sec, /ENGLISH/, "section content is English");
assert.match(sec, /### Overview/, "uses the section enTitle");
const ref = buildRefinePrompt(PRD_SECTIONS[0], "Warung", parsePlan(minimalPlanJson), "### Overview\nold", "tambah target user");
assert.match(ref, /<content>/, "refine emits one content block");
assert.match(ref, /tambah target user/, "refine carries the instruction");

// Cross-section consistency: canonical names + anti-conflict rules reach both prompts.
for (const p of [sec, ref]) {
  assert.match(p, /Terminology|canonical name/i, "prompt points at the canonical terminology");
  assert.match(p, /synonym/i, "prompt forbids alternate names for an entity/role");
  assert.match(p, /Non-Goals must not overlap|must not overlap/i, "prompt keeps Goals and Non-Goals disjoint");
  assert.match(p, /functional requirement/i, "prompt ties stories to functional requirements");
}

const ctx = buildPrdContext([{ key: "prd.overview", content_md: "### Problem\nX" }, { key: "prd.goals", content_md: "" }]);
assert.match(ctx, /X/, "context includes filled content");
assert.match(ctx, /Belum diisi/, "context marks empty sections");

const plan = buildPlanPrompt("Warung", "aplikasi kasir untuk warung kopi");
assert.match(plan, /App Playbook/, "plan prompt carries the playbook");
assert.match(plan, /JSON/, "plan prompt demands JSON");
for (const s of PRD_SECTIONS) assert.ok(plan.includes(s.key), `plan prompt lists ${s.key}`);
assert.match(plan, /"chosen"/, "plan prompt asks for a chosen value per decision");
assert.match(plan, /user actually picked/i, "plan prompt tells the model to mirror the user's choice");
assert.match(plan, /"terminology"/, "plan prompt asks for canonical terminology");
assert.match(plan, /"entities"/, "terminology lists canonical entities");
assert.match(plan, /"roles"/, "terminology lists canonical roles");
assert.match(plan, /"glossary"/, "terminology carries a glossary");

const dr = buildDecisionsRefinePrompt(
  "Decisions:\n- Pembayaran, chosen: Transfer (recommended: Transfer; options: Transfer, QRIS)",
  "jadikan QRIS",
);
assert.match(dr, /decisions/);
assert.match(dr, /jadikan QRIS/);
assert.match(dr, /"id"/);
assert.match(dr, /Pembayaran/);

const rev = buildReviewPrompt(
  "Warung",
  parsePlan("{}"),
  [
    { key: "prd.entities", content_md: "### Key Entities\n| Item | x |" },
    { key: "prd.goals", content_md: "" },
  ],
);
assert.match(rev, /fresh eyes|did not write|reviewer/i, "review prompt sets the fresh-eyes reviewer role");
assert.match(rev, /"findings"/, "review prompt defines the findings contract");
assert.match(rev, /weight/, "review prompt asks for a weight");
assert.match(rev, /high|medium|low/, "review prompt names the weight levels");
assert.match(rev, /"rule"/, "review prompt requires a rule citation for fixes");
assert.match(rev, /Non-Goals|Non-Goal/i, "review prompt anchors the out-of-scope rule");
assert.match(rev, /Terminology|canonical name/i, "review prompt carries the canonical terminology");
assert.match(rev, /App Playbook/, "review prompt carries the playbook");
assert.match(rev, /### Key Entities\n\| Item \| x \|/, "review prompt inlines the section content");
assert.doesNotMatch(rev, /### Goals\n_Belum diisi_/, "empty sections are listed as empty, not inlined");
// Anti-slop writing rules reach every prompt that writes or judges document content.
for (const p of [sec, ref, rev]) {
  assert.match(p, /Writing rules/, "prompt carries the writing rules");
  assert.match(p, /"must" or "must not"/, "requirements use must / must not");
  assert.match(p, /user-friendly/, "untestable adjectives are named");
  assert.match(p, /leverage/, "inflated vocabulary is named");
  assert.match(p, /\[ASSUMPTION: common target/, "invented numbers must be tagged");
}
assert.match(rev, /Specific and testable/, "review rubric checks vague requirements");
assert.match(rev, /filler sentence/, "review may strip filler under a Writing rule");
assert.match(dp, /Tentu!/, "discovery bans chatbot openers in say");

// Section instructions: no duplicated content, no contradiction with "do not ask questions".
const byKey = Object.fromEntries(PRD_SECTIONS.map((s) => [s.key, s.aiPrompt]));
assert.match(byKey["prd.stories"], /Do not write Given\/When\/Then here/, "stories leave Gherkin to acceptance");
assert.doesNotMatch(byKey["prd.stories"], /Ask about/i, "stories prompt never asks questions");
assert.doesNotMatch(byKey["prd.functional"], /Data to store/, "entities own the data fields, not FRs");
assert.match(byKey["prd.success"], /ASSUMPTION/, "success targets are tagged when assumed");
assert.match(byKey["prd.nonfunctional"], /ASSUMPTION/, "NFR thresholds are tagged when assumed");
assert.doesNotMatch(byKey["prd.glossary"], /conversation/, "glossary is sourced from the plan, not the chat");

// Models mirror their prompt's punctuation: no em dash anywhere in what the model reads.
const fullPlan = parsePlan(JSON.stringify({
  decisions: [{ id: "D1", label: "Bayar", question: "Q", recommended: "Tunai", options: ["Tunai", "QRIS"], chosen: "Tunai" }],
  terminology: { entities: ["Produk"], roles: ["Kasir"], glossary: [{ term: "Shift", meaning: "jam kerja" }] },
}));
for (const p of [
  dp, plan, rev, dr,
  ...PRD_SECTIONS.map((s) => buildSectionFromPlanPrompt(s, "Warung", fullPlan, "kasir")),
  buildRefinePrompt(PRD_SECTIONS[4], "Warung", fullPlan, "x", "y"),
]) {
  assert.equal(p.includes("\u2014"), false, "prompt contains no em dash");
}

// Scope rules: the PRD is sized to the plan's scale (plan, section, refine, review).
for (const p of [plan, sec, ref, rev]) {
  assert.match(p, /Scope rules/, "prompt carries the scope rules");
  assert.match(p, /personal:.*small team:|small team:/s, "scope rules name the scale tiers");
  assert.match(p, /enterprise concerns/, "scope rules ban unrequested enterprise concerns");
}
assert.match(rev, /scope creep/, "review reports scope creep");

console.log("prompts.test OK");
