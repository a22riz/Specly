import assert from "node:assert";
import { parsePlan, minimalPlan, planText, mergeDecisions, normalizeDecisions, pendingDecisions, draftSnapshot } from "../lib/plan.ts";
import { PRD_SECTIONS, buildSectionFromPlanPrompt } from "../lib/prompts.ts";

const valid = JSON.stringify({
  category: "POS", industry: "ritel", scale: "small", platform: "web",
  decisions: [{ id: "payment", label: "Pembayaran", question: "Q?", recommended: "Tunai", options: ["Tunai", "QRIS"], chosen: "Tunai" }],
  assumptions: [{ id: "a1", label: "Pajak", note: "PB1 10%" }],
  outline: { "prd.overview": "problem" },
});
assert.equal(parsePlan(valid).category, "POS");
assert.equal(parsePlan("```json\n" + valid + "\n```").category, "POS", "strips fence");
assert.equal(parsePlan("here you go:\n" + valid + "\nthe end").category, "POS", "finds JSON in prose");
assert.doesNotThrow(() => parsePlan("not json at all"));
assert.equal(parsePlan("not json at all").category, minimalPlan().category, "falls back");
assert.equal(minimalPlan().decisions.length, 0);
assert.deepEqual(parsePlan(valid).decisions[0].options, ["Tunai", "QRIS"]);
// a non-empty chosen value is kept verbatim, even outside options
const bad = JSON.stringify({ ...JSON.parse(valid), decisions: [{ id: "x", label: "L", question: "Q", recommended: "R", options: ["R"], chosen: "Z" }] });
assert.equal(parsePlan(bad).decisions[0].chosen, "Z");
assert.match(planText(parsePlan(valid)), /Pembayaran/, "renders decisions");

// A chosen value that differs from the recommendation must reach the prompts,
// otherwise re-drafting after a chip change produces identical output.
const chosenDiff = JSON.stringify({
  ...JSON.parse(valid),
  decisions: [
    { id: "payment", label: "Pembayaran", question: "Q?", recommended: "Tunai", options: ["Tunai", "QRIS"], chosen: "QRIS" },
  ],
});
const parsedChosen = parsePlan(chosenDiff);
assert.equal(parsedChosen.decisions[0].chosen, "QRIS", "keeps a valid chosen value");
assert.match(planText(parsedChosen), /chosen: QRIS/, "planText renders the chosen value");
assert.match(
  buildSectionFromPlanPrompt(PRD_SECTIONS[0], "Warung", parsedChosen, "kasir"),
  /chosen: QRIS/,
  "section prompt carries the chosen value",
);
// A free-text chosen answer (not among options) must survive verbatim.
const custom = parsePlan(
  JSON.stringify({
    decisions: [
      {
        id: "pay",
        label: "Pembayaran",
        question: "Bagaimana pembayaran?",
        recommended: "Transfer",
        options: ["Transfer", "QRIS"],
        chosen: "Transfer + e-wallet",
      },
    ],
  }),
);
assert.equal(custom.decisions[0].chosen, "Transfer + e-wallet");

// mergeDecisions: stored order kept, matching ids replaced, new ids appended.
const base = parsePlan(
  JSON.stringify({
    decisions: [
      { id: "D1", label: "A", recommended: "x", options: ["x", "y"], chosen: "x" },
      { id: "D2", label: "B", recommended: "p", options: ["p", "q"], chosen: "p" },
    ],
  }),
);
const merged = mergeDecisions(base, [
  { id: "D1", label: "A", question: "", recommended: "x", options: ["x", "y"], chosen: "QRIS" },
]);
assert.equal(merged.decisions.length, 2);
assert.equal(merged.decisions.find((d) => d.id === "D1").chosen, "QRIS");
assert.equal(merged.decisions.find((d) => d.id === "D2").chosen, "p");

// A next entry with a new id is appended; stored length grows by one.
const appended = mergeDecisions(base, [
  { id: "D3", label: "C", question: "", recommended: "m", options: ["m", "n"], chosen: "m" },
]);
assert.equal(appended.decisions.length, base.decisions.length + 1);
assert.ok(appended.decisions.some((d) => d.id === "D3"), "new id appended");

// An empty next leaves every stored decision untouched.
const untouched = mergeDecisions(base, []);
assert.equal(untouched.decisions.length, base.decisions.length);
assert.equal(untouched.decisions.find((d) => d.id === "D1").chosen, "x");
assert.equal(untouched.decisions.find((d) => d.id === "D2").chosen, "p");

// normalizeDecisions: coercive, keeps only object entries that carry an id.
const norm = normalizeDecisions([
  { id: "k1", label: "L", options: ["a"] },
  { label: "no id" },
  "junk",
  null,
  { id: "", label: "blank id" },
]);
assert.equal(norm.length, 1, "keeps only id-bearing object entries");
assert.equal(norm[0].id, "k1");
assert.equal(norm[0].chosen, "", "missing chosen coerces to empty string");
assert.deepEqual(normalizeDecisions("not an array"), []);

// --- terminology: canonical names shared by every section ---
// A stored plan written before terminology existed must still parse (empty lists).
assert.deepEqual(minimalPlan().terminology, { entities: [], roles: [], glossary: [] });
assert.deepEqual(parsePlan(valid).terminology, { entities: [], roles: [], glossary: [] });

const withTerm = JSON.stringify({
  ...JSON.parse(valid),
  terminology: {
    entities: ["Produk", "Pesanan"],
    roles: ["kasir", "pemilik"],
    glossary: [{ term: "Pesanan", meaning: "satu transaksi pelanggan" }],
  },
});
const termPlan = parsePlan(withTerm);
assert.deepEqual(termPlan.terminology.entities, ["Produk", "Pesanan"]);
assert.deepEqual(termPlan.terminology.roles, ["kasir", "pemilik"]);
assert.equal(termPlan.terminology.glossary[0].term, "Pesanan");
assert.equal(termPlan.terminology.glossary[0].meaning, "satu transaksi pelanggan");

// planText must surface the canonical names so every section reuses them verbatim.
const termText = planText(termPlan);
assert.match(termText, /Terminology/i, "planText renders a terminology block");
assert.match(termText, /Produk/, "planText lists canonical entities");
assert.match(termText, /kasir/, "planText lists canonical roles");
assert.match(termText, /satu transaksi pelanggan/, "planText carries the glossary meaning");

// The section prompt inherits the canonical names through the plan text.
const termSection = buildSectionFromPlanPrompt(PRD_SECTIONS[0], "Warung", termPlan, "kasir");
assert.match(termSection, /Produk/, "section prompt carries canonical entities");
assert.match(termSection, /same name|exact|synonym/i, "section prompt forbids renaming entities");

console.log("plan.test OK");

// A model that echoes the literal word "recommended" as chosen falls back to the option text.
const echoed = parsePlan(
  JSON.stringify({
    decisions: [{ id: "D1", label: "WA", recommended: "Tombol wa.me", options: ["Tombol wa.me", "API"], chosen: "recommended" }],
  }),
);
assert.equal(echoed.decisions[0].chosen, "Tombol wa.me");

// --- pendingDecisions / draftedWith ---
const dec = (id, chosen) => ({ id, label: id, question: "", recommended: chosen, options: [chosen], chosen });
const legacy = { ...minimalPlan(), decisions: [dec("D1", "a"), dec("R1", "b")] };
assert.deepEqual(pendingDecisions(legacy).map((d) => d.id), ["R1"], "legacy plan: only review decisions are pending");
assert.deepEqual(pendingDecisions(null), [], "no plan, nothing pending");

const drafted = { ...legacy, draftedWith: draftSnapshot(legacy) };
assert.deepEqual(pendingDecisions(drafted), [], "freshly drafted: nothing pending");
const edited = { ...drafted, decisions: [dec("D1", "changed"), dec("R1", "b"), dec("R2", "c")] };
assert.deepEqual(pendingDecisions(edited).map((d) => d.id), ["D1", "R2"], "changed and new decisions are pending");

const roundTrip = parsePlan(JSON.stringify({ ...drafted, draftedWith: { D1: "a", R1: "b" } }));
assert.deepEqual(roundTrip.draftedWith, { D1: "a", R1: "b" }, "parsePlan keeps draftedWith");
assert.equal(parsePlan(valid).draftedWith, undefined, "absent draftedWith stays absent");
console.log("pending OK");
