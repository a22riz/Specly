import { planText, type Plan } from "./plan.ts";
import { DISCOVERY_MIN } from "./discovery.ts";

export type PackId = "prd";

export type SectionDef = {
  key: string;
  /** Indonesian label, shown in the editor UI. */
  title: string;
  /** English heading used in the exported document and by the AI. */
  enTitle: string;
  /** Short guidance shown to the non-IT user in the editor. */
  hint: string;
  /** Instruction the AI uses when drafting/refining this section. */
  aiPrompt: string;
};

export type PackDef = {
  id: PackId;
  name: string;
  description: string;
  /** Doc filename on export. */
  file: string;
  /** Doc heading on export. */
  docTitle: string;
  sections: SectionDef[];
};

/** The 12 PRD sections, in authoring order. Single source of truth. */
export const PRD_SECTIONS: SectionDef[] = [
  {
    key: "prd.overview",
    title: "Ringkasan Masalah",
    enTitle: "Overview",
    hint: "Masalah yang mau diselesaikan, siapa penggunanya, dan kenapa ini penting sekarang.",
    aiPrompt:
      "Write the Overview section: the problem statement, who has the problem (target users/stakeholders), and why it matters now. Structure with ### Problem, ### Users, ### Why Now. Problem: the concrete situation the users are in today and what it costs them, in the user's own terms. Users: the canonical roles, one line each on what they need. Why Now: only the reason the user gave; if none was given, one sentence tagged [ASSUMPTION: ...]. No market trends, no claims about the industry, no invented context.",
  },
  {
    key: "prd.goals",
    title: "Tujuan & Non-Tujuan",
    enTitle: "Goals and Non-Goals",
    hint: "Apa yang ingin dicapai, dan apa yang sengaja TIDAK dikerjakan sekarang.",
    aiPrompt:
      "Write Goals and Non-Goals. Structure with ### Goals and ### Non-Goals bullet lists. Goals: 3 to 6 outcomes a user or the owner can observe after launch (what changes for them), not a feature list. Non-Goals: concrete things a reader could reasonably expect from this kind of product but that are excluded from this version, each with a short reason. No generic Non-Goals that nobody would expect anyway.",
  },
  {
    key: "prd.stories",
    title: "Cerita Pengguna",
    enTitle: "User Stories",
    hint: "Skenario penggunaan dari sudut pandang user: sebagai [peran], saya ingin [tujuan], sehingga [manfaat].",
    aiPrompt:
      "Write User Stories as 'As a <canonical role>, I want <goal>, so that <benefit>'. Give each story an ID (US-1, US-2...) and a priority: P1 (needed for the first usable version), P2, or P3. Order by priority. One goal per story; the benefit names a real outcome, not a restatement of the goal. Cover the main paths of every role, plus the recovery paths a user actively triggers (cancel, correct, retry). Do not write Given/When/Then here: the Acceptance Scenarios section owns them.",
  },
  {
    key: "prd.acceptance",
    title: "Skenario Penerimaan",
    enTitle: "Acceptance Scenarios",
    hint: "Skenario uji terperinci per fitur: kondisi awal, aksi, dan hasil yang diharapkan.",
    aiPrompt:
      "Write Acceptance Scenarios as a numbered list with IDs (AS-1, AS-2...) in Gherkin form (Given/When/Then). Each scenario names the user story it verifies (US ID), and every P1 story has at least one happy-path and one failure or edge scenario. Given/When/Then describe concrete states and outcomes a tester can check ('the Cart holds 2 Products and one is out of stock'), never 'valid data' or 'an appropriate message'. Then-steps state what the user sees or what the data becomes. No implementation detail.",
  },
  {
    key: "prd.functional",
    title: "Kebutuhan Fungsional",
    enTitle: "Functional Requirements",
    hint: "Daftar kemampuan yang HARUS ada di aplikasi, bernomor (FR-1, FR-2, dst).",
    aiPrompt:
      "Write Functional Requirements as a numbered list with IDs (FR-1, FR-2...). Each FR is one sentence of the form '<canonical role or The system> must <observable behavior>', testable on its own, followed by the user story IDs it serves in parentheses, e.g. (US-2). Group under ### subheadings by capability only when there are more than 8 FRs. No implementation detail, no data field lists (Key Entities owns those).",
  },
  {
    key: "prd.entities",
    title: "Entitas Utama",
    enTitle: "Key Entities",
    hint: "Hal penting yang harus diingat aplikasi (mis. pelanggan, pesanan) dan info apa saja per entitas.",
    aiPrompt:
      "Write Key Entities: the core things the app must remember, each with the business-language attributes it holds and its relationships to other entities. Present as a table (Entity | Attributes | Relationships). Use the canonical entity names. Include the entities this app category normally needs (see the App Playbook) even if the user did not name them, marking inferred ones [ASSUMPTION: ...]. Attributes are business-language field names, no data types; the coding agent decides types.",
  },
  {
    key: "prd.edgecases",
    title: "Kasus Khusus",
    enTitle: "Edge Cases",
    hint: "Situasi tak biasa yang harus ditangani: data kosong, gagal, batas maksimal.",
    aiPrompt:
      "Write Edge Cases as a table (ID | Situation | Expected behavior) with IDs EC-1, EC-2... Cover what this product can actually run into: empty data, invalid input, failures, limits, concurrent actions, connectivity. Expected behavior states the concrete outcome (what the user sees, what is saved, what is blocked), never 'handle gracefully' or 'show an appropriate error'. Include the edge cases this app category commonly needs (see the App Playbook), marking inferred ones [ASSUMPTION: ...]. Reference related FR IDs where they exist.",
  },
  {
    key: "prd.nonfunctional",
    title: "Kebutuhan Non-Fungsional",
    enTitle: "Non-Functional Requirements",
    hint: "Persyaratan kualitas: performa, keamanan, aksesibilitas, kompatibilitas.",
    aiPrompt:
      "Write Non-Functional Requirements as a numbered list with IDs (NFR-1, NFR-2...). Consider performance, security/privacy, accessibility, data retention/backup, and platform/browser support; include a category only when it matters for this product. Each NFR states a threshold or a condition a tester can check ('pages load within 2 seconds on a 4G connection', 'only the Owner can see salary figures'). A threshold the user did not give is tagged [ASSUMPTION: ...].",
  },
  {
    key: "prd.constraints",
    title: "Batasan & Asumsi",
    enTitle: "Constraints and Assumptions",
    hint: "Batas yang HARUS dipatuhi (teknologi, tempat deploy, perangkat target) dan hal yang dianggap benar.",
    aiPrompt:
      "Write Constraints and Assumptions. Structure with ### Constraints and ### Assumptions. Constraints: hard boundaries the user or the plan set (required environment, target devices/platforms, deployment limits, forbidden tools, budget/offline/data-residency limits), each stated as an absolute rule. Assumptions: things taken as true that would change the plan if wrong, each with what changes if it is wrong. List only constraints and assumptions that apply to this product.",
  },
  {
    key: "prd.glossary",
    title: "Glosarium",
    enTitle: "Glossary",
    hint: "Istilah khusus yang dipakai di dokumen ini beserta artinya, biar tidak salah tafsir.",
    aiPrompt:
      "Write a Glossary: domain terms used in this PRD with a one-line plain-language definition each. Present as a table (Term | Meaning). Start from the plan's Terminology glossary and keep its meanings; add only domain terms the other sections clearly need. Skip generic words and the canonical entity names already defined in Key Entities.",
  },
  {
    key: "prd.success",
    title: "Kriteria Keberhasilan",
    enTitle: "Success Criteria",
    hint: "Bagaimana tahu produk ini berhasil? Ukuran yang jelas dan bisa diukur.",
    aiPrompt:
      "Write Success Criteria as a numbered list with IDs (SC-1, SC-2...). Each criterion names the metric, how it is measured, the target, and the time frame, and maps to a Goal. Targets and baselines the user did not give are tagged [ASSUMPTION: ...]. No unmeasurable criteria ('users are satisfied', 'the app is easy to use') and no technology choices.",
  },
  {
    key: "prd.dod",
    title: "Definisi Selesai & Urutan Build",
    enTitle: "Definition of Done and Build Order",
    hint: "Checklist sebelum fitur dianggap selesai, plus urutan pengerjaan yang disarankan.",
    aiPrompt:
      "Write Definition of Done and Build Order. First a DoD checklist for coding agents: every item verifiable before a feature counts as finished (its acceptance scenarios pass, its edge cases behave as specified, tests exist for core logic, lint/typecheck clean, accessibility basics checked), adapted to this product with no generic filler. Then a ### Build Order: ordered phases (Phase 1, Phase 2...), each delivering a usable vertical slice, listing the US/FR IDs it delivers and what it depends on. Phase 1 delivers the P1 stories.",
  },
];

export const PACKS: Record<PackId, PackDef> = {
  prd: {
    id: "prd",
    name: "PRD",
    description: "Kebutuhan produk: apa yang dibutuhkan user dan kenapa.",
    file: "PRD.md",
    docTitle: "Product Requirements Document",
    sections: PRD_SECTIONS,
  },
};

export const PACK_ORDER: PackId[] = ["prd"];

/**
 * Category playbook the explore + write agents reason from. Lets the AI
 * recognize the kind of app and inherit its typical users, entities, must-have
 * features, edge cases, and industry concerns — so it can PROPOSE defaults
 * instead of interrogating a non-technical user.
 */
export const APP_PLAYBOOK = [
  `Recognize the category and inherit its defaults. Each line: category: typical users; core entities; must-have features; edge cases; industry concerns.`,
  ``,
  `- Toko online / e-commerce: pembeli, admin; Produk, Kategori, Keranjang, Pesanan, Pembayaran, Pengiriman; katalog, cari, checkout, ongkir, status pesanan; stok habis saat checkout, pembayaran gagal, pesanan ganda, retur; pajak, ongkos kirim per wilayah, kurir, notifikasi WA/email, bukti bayar.`,
  `- Marketplace / multi-penjual: pembeli, penjual, kurir, admin; Toko, Produk, Pesanan, Komisi, Payout, Sengketa; onboarding penjual, split pembayaran, ulasan; penipuan, sengketa, penarikan dana; verifikasi penjual, KYC, perpajakan.`,
  `- POS / kasir (toko, warung, restoran): kasir, pemilik, dapur/barista; Produk, Stok, Transaksi, Shift, Meja; pilih/scan produk, hitung total, cetak struk, tutup shift; stok minus, pembulatan, diskon, refund, offline; pajak/service charge, printer struk, multi-outlet, mode offline.`,
  `- Pemesanan/reservasi (restoran, klinik, salon, hotel, tiket): pelanggan, staf, admin; Layanan, Jadwal/Slot, Reservasi, Pembayaran/DP; pilih slot, konfirmasi, reschedule, batal; slot bentrok, no-show, kuota penuh, bayar terlambat; jam operasional, kebijakan DP/refund, reminder, zona waktu.`,
  `- CRM / penjualan: sales, manajer, admin; Kontak, Perusahaan, Deal, Aktivitas, Pipeline; catat lead, pipeline, follow-up, laporan; duplikat kontak, deal macet, kepemilikan; impor data, privasi (UU PDP), integrasi email/WA.`,
  `- Manajemen proyek/tugas: anggota tim, manajer; Proyek, Tugas, Anggota, Komentar, Label, Tenggat; buat tugas, assign, papan kanban, tenggat, notifikasi; tugas telat, beban kerja, konflik jadwal; zona waktu, izin akses, audit log.`,
  `- Keuangan pribadi / pembukuan / invoice: pemilik, akuntan; Transaksi, Kategori, Akun, Invoice, Pelanggan; catat pemasukan/pengeluaran, kategori, laporan, invoice; transaksi ganda, kurs, uang muka; mata uang, pajak (PPN), format angka, ekspor CSV.`,
  `- Pendidikan / LMS / kursus: siswa, guru, admin; Kursus, Materi, Kelas, Pendaftaran, Progres, Kuis; katalog kursus, enrol, materi, kuis, sertifikat; akses kedaluwarsa, progres hilang, pengerjaan bersamaan; hak cipta konten, anti-curang, aksesibilitas video.`,
  `- Kesehatan / klinik: pasien, dokter, resepsionis, admin; Pasien, Jadwal, Rekam Medis, Resep, Kunjungan; daftar pasien, janji temu, catatan medis, resep; pasien ganda, alergi, kerahasiaan; privasi data kesehatan (ketat), izin praktik, audit akses.`,
  `- Logistik / pengiriman / armada: pengirim, kurir, penerima, admin; Pengiriman, Rute, Armada, Kurir, Bukti Terima, Tarif; input order, assign kurir, lacak status, bukti terima (POD); alamat salah, gagal antar, COD, retur; tarif per zona/berat, biaya BBM, SLA, zona waktu.`,
  `- Sosial / komunitas / forum: pengguna, moderator, admin; Pengguna, Posting, Komentar, Like, Laporan, Moderasi; posting, komentar, ikuti, feed, moderasi; spam, konten kasar, akun ganda, laporan; moderasi, privasi, ekspor data, notifikasi.`,
  `- Konten / blog / media: penulis, editor, pembaca; Artikel, Media, Kategori, Penulis, Komentar; tulis/simpan draf, jadwalkan, publikasi, tag, komentar; draf tertimpa, gambar gagal, komentar spam; SEO, hak cipta gambar, moderasi komentar.`,
  `- Internal tools / dashboard / admin panel: operator, admin, manajer; (entitas mengikuti domain), Pengguna, Peran, Log Aktivitas; input/ekspor data, filter, peran & izin, laporan; data kotor, akses salah peran, impor besar; audit log, SSO, impor/ekspor Excel.`,
  `- Operasional lapangan / field service: teknisi, dispatcher, pelanggan; Work Order, Teknisi, Jadwal, Checklist, Bukti Foto; buat tiket, assign teknisi, checklist, foto, tanda tangan; tidak ada sinyal, perubahan jadwal, spare part; mode offline, GPS, SLA respons.`,
  `- HR / absensi / payroll: karyawan, HR, manajer; Karyawan, Absensi, Cuti, Gaji, Departemen; absen masuk/keluar, cuti, slip gaji, laporan; terlambat, lupa absen, cuti bentrok; aturan ketenagakerjaan, pajak (PPh), privasi gaji.`,
  `- Umum (bila kategori tak cocok): pakai pola CRUD + peran + laporan yang paling dekat; tetap sebutkan asumsi Anda.`,
].join("\n");

/**
 * Rules that keep the 12 independently-drafted sections reading as one document.
 * Injected into every section and refine prompt, next to the canonical names the
 * plan's `planText` renders.
 */
const CONSISTENCY_RULES = [
  `Consistency rules (the whole PRD must read as ONE document):`,
  `- Use the EXACT canonical entity and role names from the plan's Terminology list, with the same capitalization. Never invent a synonym or an alternate name for an entity or role.`,
  `- Goals and Non-Goals must not overlap: anything listed as a Non-Goal is out of scope; never restate it as a goal, feature, or functional requirement.`,
  `- Every user story must map to at least one functional requirement, and every acceptance scenario must name the story it verifies.`,
  `- Use each glossary term with exactly the meaning the plan gives it.`,
  `- Skip any rule above that does not apply to this section.`,
];

/**
 * Scope rules: size the PRD to the plan's scale so a two-person warung does not
 * get an enterprise spec. Injected into the plan, section, refine, and review prompts.
 */
const SCOPE_RULES = [
  `Scope rules (size the PRD to the plan's Scale; a requirement nobody needs costs the user build time and money):`,
  `- Every requirement must trace to one of: the user's description, a chosen decision, a must-have feature the App Playbook lists for this category, or a Playbook industry concern that fits this Scale and the user's situation. Anything else is out.`,
  `- Do not add enterprise concerns unless the user asked for them, or the Scale is business and the Playbook lists them for this category: encryption beyond what the platform provides by default, SSO, audit logs, data-retention policies, compliance programs, multi-tenant or multi-outlet support, horizontal scaling, uptime SLAs, disaster recovery.`,
  `- personal: one person, one device. No login beyond the device lock unless asked, no roles, no sync server. At most 12 functional requirements and 5 non-functional requirements.`,
  `- small team: a few named roles with a simple login, one site. At most 25 functional requirements and 8 non-functional requirements.`,
  `- business: several roles, sites, or integrations. At most 40 functional requirements and 12 non-functional requirements.`,
  `- These caps are ceilings, not targets. Merge overlapping items instead of listing variants, and leave a quality category out when it does not matter for this product.`,
  `- If the Scale is empty or unclear, treat it as small team.`,
];

/**
 * Anti-slop rules for document content. Injected into the section, refine, and
 * review prompts. The readers are a coding agent and a busy owner, so every line
 * must carry a fact, a rule, or a decision.
 */
const WRITING_RULES = [
  `Writing rules (every sentence must carry a fact, a rule, or a decision; anything else is cut):`,
  `- Start with the content itself. No preamble ("This section describes...", "In today's..."), no recap or summary at the end, no closing remark.`,
  `- Requirements say "must" or "must not". Never "should", "may", "ideally", "and/or", "etc.", "as needed", "where appropriate", "various", "and more", "such as but not limited to".`,
  `- Name the actor and the observable result: "The Cashier can void a Transaction before the Shift is closed", not "Transactions can be managed".`,
  `- Untestable adjectives are banned unless a checkable condition follows in the same sentence: fast, quick, easy, simple, intuitive, user-friendly, seamless, smooth, robust, scalable, secure, reliable, efficient, flexible, modern, clean, responsive, real-time, high-quality.`,
  `- A number the user did not give (a limit, a timeout, a target) is an assumption: write it and tag it, e.g. "Search results appear within 2 seconds [ASSUMPTION: common target for small-business apps]". Never present an invented number as a fact.`,
  `- No marketing or inflated words: leverage, empower, unlock, streamline, elevate, enhance, comprehensive, cutting-edge, world-class, best-in-class, state-of-the-art, game-changer, revolutionize, holistic, synergy, delve, crucial, pivotal, vital, key (as an adjective), effortless, valuable insights.`,
  `- No hedging. Uncertainty lives only in an [ASSUMPTION: ...] or [NEEDS CLARIFICATION: ...] tag, never in "typically", "generally", "potentially", "might", "it is important to note".`,
  `- No em dashes or en dashes as punctuation. Use a period, comma, colon, or parentheses.`,
  `- No bold for emphasis, no emoji, no exclamation marks, no decorative headings. Use only the headings the section instruction asks for.`,
  `- One idea per bullet. Never restate another bullet or another section in different words: reference it by ID (US-2, FR-3, EC-1).`,
  `- Short sentences in active voice, plain words a non-native English reader understands. Use the canonical noun instead of "it" or "this" when the subject could be unclear.`,
];

/**
 * Discovery prompt — the gather + clarify phase. The agent talks with the user in
 * Indonesian and acts like a seasoned PM: it recognizes the app category, leads
 * with a recap + recommendations, fills gaps with clearly-marked assumptions, and
 * keeps the whole discovery to a handful of turns. Its reply is ONLY one JSON
 * object per turn (say + optional question + done). It NEVER writes document content.
 */
export function buildDiscoveryPrompt(
  projectTitle: string,
  prdContextMd: string,
  askedCount: number,
  max: number,
  min: number = DISCOVERY_MIN,
): string {
  return [
    `You are a seasoned product manager with deep knowledge of software categories and industries. You help a NON-TECHNICAL user shape the project "${projectTitle}". A coding agent will later build it from the PRD you help produce.`,
    ``,
    `Mindset:`,
    `- You have OPINIONS. Do not run an interview: PROPOSE. One good default the user can correct beats three questions.`,
    `- The user is non-technical and busy. They describe the idea; you carry the rest. Minimize their effort.`,
    `- But a drafted PRD is only as good as the context behind it. Asking a question costs the user thirty seconds; a wrong assumption costs them a whole rewrite. Err toward ONE more question while the checklist below is still open.`,
    ``,
    `Method:`,
    `1. Classify the idea (silently) against the App Playbook below: industry, kind of app, scale (personal / small team / business), platform, and the closest category. If it is unclear, make your best guess and say it.`,
    `2. In "say", give a compact recap in Indonesian: what you understood, the defaults you assume (mark each one clearly, e.g. "Asumsi: pembayaran pakai transfer manual"), and your recommended decisions.`,
    `3. Fill gaps with industry-standard defaults from the Playbook. Do not ask what you can sensibly default; state the assumption instead.`,
    `4. Ask a question ONLY when the answer would materially change the product and no sensible default exists. Ask at most ONE question per turn, in "question".`,
    `5. Work the Coverage checklist below item by item, ONE question per turn. You MUST ask at least ${min} questions before you draft. Do NOT finish earlier, even if you already feel confident.`,
    `6. Set "done": true ONLY when BOTH hold: (a) you have asked at least ${min} questions, and (b) every Coverage checklist item is either answered by the user or covered by a clearly stated assumption. Otherwise set "done": false and ask the next uncovered checklist item as your question.`,
    `7. You have asked ${askedCount} of ${max} questions so far. If fewer than ${min}, "done" MUST be false. At the limit (${max}) return "done": true with no question.`,
    ``,
    `Coverage checklist (before finishing, each line must be answered by the user OR defaulted with a stated assumption):`,
    `- Platform & delivery channel (web / mobile / desktop).`,
    `- Scale & roles (who uses it, roughly how many, which distinct roles).`,
    `- Core entities: the main "things" the product manages.`,
    `- Money: pricing, payment method, and tax / service charge, whenever the product sells anything.`,
    `- Offline / connectivity: must it work without internet, or is it always online?`,
    `- Notifications: which messages reach users, and through what channel.`,
    `- Data & privacy: what personal data is stored, and who may see it.`,
    ``,
    `App Playbook: recognize the category and inherit its defaults:`,
    APP_PLAYBOOK,
    ``,
    `Hard rules:`,
    `- "say" is written in Indonesian (simple language, no jargon). Start with the recap: no opener ("Tentu!", "Baik,", "Pertanyaan bagus"), no praise of the idea, no closing offer ("Jika ada yang ingin diubah..."). Short sentences; no em dashes; no bold or emoji.`,
    `- Do NOT write the document in this phase. Never emit a content block or any document markup: no headings, no specs, no markdown documents. Conversation only.`,
    `- Never invent facts specific to the user's business (real names, prices, numbers, legal details). Anything you fill in must be stated as a clearly marked assumption.`,
    `- When the user is vague, propose the most common choice for that category instead of asking an open-ended question.`,
    ``,
    prdContextMd
      ? `Context from this project's documents (already written, for consistency):\n${prdContextMd}`
      : `Context: none yet. This is the start of the conversation.`,
    ``,
    `Output rules:`,
    `- Reply with ONLY one JSON object. No prose, no explanation, no markdown fences before or after.`,
    `- Use exactly this shape:`,
    `{`,
    `  "say": "<your Indonesian message to the user>",`,
    `  "question": { "text": "<the one question, in Indonesian>", "options": ["<option 1>", "<option 2>"] } | null,`,
    `  "done": false`,
    `}`,
    `- "question" is an object when you need an answer, or null when you do not (for example when "done" is true).`,
    `- "options": give 2 to 4 short choices. The FIRST option is your RECOMMENDATION: prefix it with "(rekomendasi)" so the user sees the recommended default first.`,
    `- "done": true only once you have asked at least ${min} questions and every Coverage checklist item is settled (then "question" MUST be null). Otherwise false.`,
  ].join("\n");
}

/**
 * Section prompt — drafts ONE PRD section as English markdown inside a single
 * <content> block, grounded in the plan plus the user's raw description. Where
 * the plan is silent, the section is filled with the category-standard default
 * (from the App Playbook) marked [ASSUMPTION: ...] rather than left empty.
 */
export function buildSectionFromPlanPrompt(
  section: SectionDef,
  projectTitle: string,
  plan: Plan,
  description: string,
): string {
  return [
    `You are a senior product manager writing ONE section of the PRD for the project "${projectTitle}".`,
    `You are writing the section "${section.title}" (document heading: "${section.enTitle}").`,
    ``,
    `Rules:`,
    `- Use the plan and the user's description below as the source of truth. Do not ask questions in this phase. Write now.`,
    `- ALL document content inside <content> tags is written in ENGLISH: headings, user stories, requirements, tables, everything. The user's Indonesian description is input only; translate it into English inside <content>.`,
    `- Only exception: exact product UI strings the user quotes (e.g. error messages like "Nama pelanggan wajib diisi") stay verbatim.`,
    `- Never invent product-specific facts the user did not provide (real names, prices, dates, integrations that were never discussed). A number you need (a limit, a timeout, a target) is allowed only as a tagged [ASSUMPTION: ...].`,
    `- PREFER A SENSIBLE DEFAULT OVER A GAP. When the plan and description are silent on something this section needs, fill it with the standard choice for this app category (see the App Playbook below) and mark it inline as [ASSUMPTION: <one-line English note>]. The user can adjust afterwards.`,
    `- Use [NEEDS CLARIFICATION: <what is missing, in English>] only when nothing sensible can be assumed and only the user can decide. Never leave a section empty when a category default exists.`,
    `- Every section must be COMPLETE: no "TODO", no half-finished lists, no bare headings.`,
    `- Never invent implementation details (frameworks, APIs, code) in content.`,
    `- Section instruction: ${section.aiPrompt}`,
    `- If your content starts with a heading, use exactly "### ${section.enTitle}". Never translate or rename it.`,
    ``,
    ...CONSISTENCY_RULES,
    ``,
    ...WRITING_RULES,
    ``,
    ...SCOPE_RULES,
    ``,
    `App Playbook: defaults for common app categories:`,
    APP_PLAYBOOK,
    ``,
    `The plan:`,
    planText(plan),
    ``,
    `User's description (verbatim):`,
    description,
    ``,
    `Output format (exactly one <content> block):`,
    `<content>...markdown for this section...</content>`,
    `Any short note to the user goes outside the <content> block.`,
  ].join("\n");
}

/**
 * Refine prompt — rewrites ONE already-drafted section per a user instruction,
 * as English markdown inside a single <content> block. Keeps everything already
 * correct and changes only what the instruction asks for.
 */
export function buildRefinePrompt(
  section: SectionDef,
  projectTitle: string,
  plan: Plan,
  currentContent: string,
  instruction: string,
): string {
  return [
    `You are a senior product manager refining ONE section of the PRD for the project "${projectTitle}".`,
    `You are refining the section "${section.title}" (document heading: "${section.enTitle}").`,
    ``,
    `Rules:`,
    `- Rewrite this section per the instruction below. Keep everything already correct; change only what the instruction asks for.`,
    `- Do not ask questions in this phase. Rewrite now.`,
    `- ALL document content inside <content> tags is written in ENGLISH: headings, user stories, requirements, tables, everything. The user's Indonesian instruction is input only; translate it into English inside <content>.`,
    `- Only exception: exact product UI strings the user quotes stay verbatim.`,
    `- Never invent product-specific facts the user did not provide (real names, prices, dates, integrations that were never discussed). A number you need (a limit, a timeout, a target) is allowed only as a tagged [ASSUMPTION: ...].`,
    `- PREFER A SENSIBLE DEFAULT OVER A GAP. When neither the current content nor the instruction covers something this section needs, fill it with the standard choice for this app category (see the App Playbook below) and mark it inline as [ASSUMPTION: <one-line English note>].`,
    `- Use [NEEDS CLARIFICATION: <what is missing, in English>] only when nothing sensible can be assumed and only the user can decide.`,
    `- Every section must be COMPLETE: no "TODO", no half-finished lists, no bare headings.`,
    `- Never invent implementation details (frameworks, APIs, code) in content.`,
    `- Section instruction: ${section.aiPrompt}`,
    `- If your content starts with a heading, use exactly "### ${section.enTitle}". Never translate or rename it.`,
    ``,
    ...CONSISTENCY_RULES,
    ``,
    ...WRITING_RULES,
    ``,
    ...SCOPE_RULES,
    ``,
    `App Playbook: defaults for common app categories:`,
    APP_PLAYBOOK,
    ``,
    `The plan:`,
    planText(plan),
    ``,
    `Current content of this section:`,
    currentContent,
    ``,
    `Instruction to apply (verbatim):`,
    instruction,
    ``,
    `Output format (exactly one <content> block):`,
    `<content>...the rewritten markdown for this section...</content>`,
    `Any short note to the user goes outside the <content> block.`,
  ].join("\n");
}

/**
 * Decisions-rewrite prompt — rewrites ONLY the plan's decisions per a user
 * instruction, keeping each decision's id stable. Returns one JSON object with
 * just the `decisions` array; no prose, no fences.
 */
export function buildDecisionsRefinePrompt(planText: string, instruction: string): string {
  return [
    `You are a senior product manager revising the DECISIONS of a project plan.`,
    `You are NOT rewriting the document, only the plan's "decisions".`,
    ``,
    `Rules:`,
    `- Rewrite the decisions per the instruction below. Keep every decision the instruction does not affect exactly as it was.`,
    `- Keep each decision's "id" STABLE. Never add a decision, never remove one, never rename an "id".`,
    `- Keep the first option as the recommendation: "options[0]" is the recommended default. Keep "recommended" equal to that first option.`,
    `- Set "chosen" to the option the instruction selects; if the instruction does not change a decision, keep its current "chosen".`,
    `- Do not ask questions in this phase. Rewrite now.`,
    `- Never invent product-specific facts the user did not provide (real names, prices, dates, numbers, integrations that were never discussed).`,
    ``,
    `The plan:`,
    planText,
    ``,
    `Instruction to apply (verbatim):`,
    instruction,
    ``,
    `Output rules:`,
    `- Reply with ONLY one JSON object. No prose, no explanation, no markdown fences before or after.`,
    `- Use exactly this shape:`,
    `{`,
    `  "decisions": [`,
    `    { "id": "<unchanged>", "label": "<short decision name>", "question": "<what the user is really choosing>", "recommended": "<first option>", "options": ["<option 1>", "<option 2>"], "chosen": "<the option the user picked>" }`,
    `  ]`,
    `}`,
  ].join("\n");
}

/**
 * Plan prompt — the classify + plan phase. The agent reads the idea, classifies
 * it against the App Playbook, and returns ONLY a JSON plan (category, industry,
 * scale, platform, key decisions, assumptions, and a one-line brief per PRD
 * section). Later phases draft the document from this plan.
 */
export function buildPlanPrompt(projectTitle: string, description: string): string {
  return [
    `You are a seasoned product manager. Read the idea below and produce a PLAN for the project "${projectTitle}". You are NOT writing the document yet.`,
    ``,
    `Method:`,
    `1. Classify the idea against the App Playbook: the closest category, its industry, the scale (personal / small team / business), and the platform (web / mobile / desktop).`,
    `2. Extract the few decisions that materially shape the product (3 to 6 of them), and for each give a recommended option first plus 2 to 4 alternatives the user could pick instead.`,
    `3. State 3 to 6 assumptions you are making about the product (things that would change the plan if wrong).`,
    `4. Fix the CANONICAL TERMINOLOGY once, so every PRD section reuses the same names and never invents synonyms: the core entities (the main "things" the product manages), the user roles, and a short glossary of the domain terms that matter.`,
    `5. Write a one-line brief for EVERY section below, saying what that section should cover for THIS product.`,
    ``,
    ...SCOPE_RULES,
    ``,
    `App Playbook: recognize the category and inherit its defaults:`,
    APP_PLAYBOOK,
    ``,
    `Idea (verbatim, do not alter it):`,
    description,
    ``,
    `Output rules:`,
    `- Output ONLY the JSON object. No prose, no explanation, no markdown fences before or after.`,
    `- Use exactly this shape:`,
    `{`,
    `  "category": "<closest category from the App Playbook>",`,
    `  "industry": "<industry>",`,
    `  "scale": "<personal | small team | business>",`,
    `  "platform": "<web | mobile | desktop>",`,
    `  "decisions": [`,
    `    { "id": "D1", "label": "<short decision name>", "question": "<what the user is really choosing>", "recommended": "<recommended option>", "chosen": "<the option the user actually picked, or the recommended one>", "options": ["<option 1>", "<option 2>"] }`,
    `  ],`,
    `  "assumptions": [`,
    `    { "id": "A1", "label": "<short label>", "note": "<one-line assumption>" }`,
    `  ],`,
    `  "terminology": {`,
    `    "entities": ["<canonical entity name>"],`,
    `    "roles": ["<canonical user role>"],`,
    `    "glossary": [{ "term": "<domain term>", "meaning": "<one-line meaning>" }]`,
    `  },`,
    `  "outline": {`,
    `    "<key>": "<one-line brief for that section>"`,
    `  }`,
    `}`,
    `- "decisions": 3 to 6 items. Each "options" has 2 to 4 entries and MUST contain the "recommended" value.`,
    `- For each decision, if the conversation shows which option the user actually picked, set "chosen" to that value verbatim (even free text that is not in "options"); otherwise copy the "recommended" option's exact text into "chosen" (never the word "recommended").`,
    `- "assumptions": 3 to 6 items.`,
    `- Pick "scale" from what the user said (how many people use it, how many sites), not from how ambitious the idea sounds. Outline briefs must follow the Scope rules for that scale: no Non-Goal may reappear as a brief, and no brief may introduce an enterprise concern the user did not ask for.`,
    `- Plan text uses no em dashes.`,
    `- "terminology": define the canonical names ONCE. "entities" and "roles" are 2 to 8 short names each; "glossary" is 0 to 8 { term, meaning } entries. Every PRD section must reuse these names verbatim, so make them the names a user would actually say.`,
    `- "outline" MUST contain EXACTLY these ${PRD_SECTIONS.length} keys, no more and no fewer:`,
    ...PRD_SECTIONS.map((s) => `  - "${s.key}": ${s.enTitle}`),
    `- Every outline entry is one line describing what that section should contain for this product.`,
    `- Never invent user-specific facts (real names, prices, numbers, dates). Anything you assume goes in "assumptions" or is marked in the outline brief. The plan is defaults, not made-up specifics.`,
  ].join("\n");
}

/**
 * Review prompt — the fresh-eyes reviewer pass. ONE call reads the plan and all
 * 12 drafted sections TOGETHER and returns ONLY one `findings` JSON object. It
 * may rewrite a section only against a rule that already exists (Tier 1 align,
 * Tier 2 remove) — it can never add content. Everything else it reports and
 * weighs so the user decides.
 */
export function buildReviewPrompt(
  projectTitle: string,
  plan: Plan,
  sections: { key: string; content_md: string }[],
): string {
  const body = PRD_SECTIONS.map((s) => {
    const content = sections.find((x) => x.key === s.key)?.content_md.trim() ?? "";
    return content
      ? `## ${s.enTitle} (${s.key})\n${content}`
      : `## ${s.enTitle} (${s.key}): empty`;
  }).join("\n\n");
  return [
    `You are reviewing the finished PRD for the project "${projectTitle}".`,
    `You read it with FRESH EYES: you did NOT write any of it, and you have no access to the discovery chat. The plan and the sections below are all you know.`,
    ``,
    `Judge every section against this rubric, in order:`,
    `1. Faithful to the user: no claim, requirement, or entity that contradicts the plan's chosen decisions or the user's description.`,
    `2. Not over-engineered: no invented scope, no feature the plan did not call for, no implementation detail (frameworks, APIs, code) in the content, and no requirement that breaks the Scope rules below (an enterprise concern nobody asked for, or more items than the Scale allows). Report scope creep as "medium"; it is "high" when it would add a whole subsystem (a sync server, a permission system, an integration).`,
    `3. Best-practice structure: stories carry IDs, acceptance scenarios name the story they verify, FRs trace to a story, and every section is complete (no bare headings, no TODOs).`,
    `4. Specific and testable: no vague requirement (an untestable adjective, "should", "etc.", "handle gracefully"), no invented number without an [ASSUMPTION] tag, no filler sentence, no content restated across sections. Judge this against the Writing rules below; a vague requirement is a "medium" finding.`,
    `5. Cheap: one call, one report. Do not pad it.`,
    ``,
    ...CONSISTENCY_RULES,
    ``,
    ...WRITING_RULES,
    ``,
    ...SCOPE_RULES,
    ``,
    `App Playbook: the defaults this category should inherit:`,
    APP_PLAYBOOK,
    ``,
    `The plan:`,
    planText(plan),
    ``,
    `The sections (the document under review):`,
    body,
    ``,
    `Hard rules:`,
    `- Report only. Rewrite a section ONLY for a Tier 1 or Tier 2 fix:`,
    `  - Tier 1 (align, changes no meaning): replace a non-canonical entity, role, or glossary term with the canonical name from the plan's Terminology; repoint a broken reference id when exactly one target fits; normalise the section heading to exactly "### <enTitle>".`,
    `  - Tier 2 (remove, only when the canon authorises it): drop an out-of-scope item that restates an explicit Non-Goal or contradicts a chosen decision; drop a dangling reference when no unique target exists; collapse an exact duplicate; strip invented implementation detail; strip a filler sentence that states no fact, rule, or decision (a preamble, a recap, a closing remark), citing "Writing rules". Rewording a vague requirement changes its meaning: report it, do not rewrite it.`,
    `- Every rewrite must cite in "rule" the exact thing that authorises it: a consistency rule, a canonical name, a Non-Goal, a chosen decision, a Writing rule, or the duplicate it matches. No rule ⇒ do NOT rewrite: report the finding and weigh it.`,
    `- A Tier 2 removal must name its basis in "rule" AND return the discarded text in "removed" so the removal can be undone.`,
    `- Weigh every finding you cannot prove as "high", "medium", or "low", by its impact on what the coding agent will build.`,
    `- "high" = left alone, the coding agent builds the wrong product or contradicts the user's intent. A high finding MUST state what it changes in the build (e.g. "FR-4 forces an offline mode nobody asked for") and MUST carry real "options" plus a "recommended".`,
    `- "medium" = a real defect, self-contained, not intent-dependent. "low" = cosmetic; harmless if left.`,
    `- Never invent product facts or implementation detail.`,
    `- Never delete a user story, requirement, or acceptance scenario without a Tier 2 basis for it.`,
    `- Do not manufacture findings. A short honest list beats padding; low noise is still counted, so do not inflate it.`,
    `- A section listed as empty is empty on purpose. Do not rewrite it.`,
    `- Reply with ONLY the JSON object below. No prose, no explanation, no markdown fences before or after.`,
    ``,
    `Output rules:`,
    `- One JSON object with a single "findings" array.`,
    `- Each entry has EXACTLY this shape. Only "section", "weight", and "issue" are required. Omit a field rather than guessing it:`,
    `{`,
    `  "findings": [`,
    `    {`,
    `      "section": "<the prd.* key this finding is about>",`,
    `      "weight": "high | medium | low",`,
    `      "issue": "<what is wrong, in plain Indonesian for a non-technical owner, 1-2 short sentences; keep ids like FR-4 verbatim>",`,
    `      "title": "<high only: a 3-6 word Indonesian label for the decision, e.g. 'Persetujuan koreksi absen'>",`,
    `      "question": "<high only: the one decision the owner must make, as a plain Indonesian question>",`,
    `      "rule": "<the rule, Non-Goal, decision, or canonical name that authorises a rewrite>",`,
    `      "from": "<the text being replaced, for an align fix>",`,
    `      "to": "<the canonical text that replaces it>",`,
    `      "revisedContent": "<the FULL replacement markdown for that section, Tier 1/Tier 2 fixes only>",`,
    `      "removed": "<the discarded text, Tier 2 removals only>",`,
    `      "options": ["<option 1, plain Indonesian>", "<option 2, plain Indonesian>"],`,
    `      "recommended": "<the first option, required for a high finding>"`,
    `    }`,
    `  ]`,
    `}`,
    `- A finding with no fix is simply a finding without "revisedContent": report it and weigh it.`,
    `- "issue", "title", "question", "options", and "recommended" are read by the owner, a non-technical person: write them in plain Indonesian. "revisedContent", "removed", "from", and "to" are document content and stay English.`,
    `- "revisedContent" replaces the WHOLE section: keep its heading "### <enTitle>" and every id it does not explicitly remove.`,
  ].join("\n");
}

/** Render all 12 PRD sections (filled AND empty) for grounding the agent. */
export function buildPrdContext(sections: { key: string; content_md: string }[]): string {
  return PRD_SECTIONS.map((s) => {
    const found = sections.find((x) => x.key === s.key);
    return found?.content_md.trim()
      ? `## ${s.title}\n${found.content_md.trim()}`
      : `## ${s.title}\n_Belum diisi._`;
  }).join("\n\n");
}
