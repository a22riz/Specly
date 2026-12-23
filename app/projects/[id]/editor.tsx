"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, Check, CircleHelp, Download, FileText, Loader2, Save, Search, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { AiTyping } from "@/components/ai-typing";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { DecisionPanel } from "@/components/decision-panel";
import { ReviewPanel, type ReviewSummary } from "@/components/review-panel";
import { finishDiscoveryAction, saveSectionAction } from "@/app/actions";
import type { Message, Project } from "@/lib/db";
import { pendingDecisions, type Plan } from "@/lib/plan";
import { PRD_SECTIONS } from "@/lib/prompts";
import { extractContent, shouldAutoRun } from "@/lib/prd";
import { DISCOVERY_MAX, parseDiscoveryTurn } from "@/lib/discovery";
import { estimateRemainingMs } from "@/lib/estimate";
import { parseSSERecords } from "@/lib/sse";

type ChatMessage = { role: "user" | "assistant"; content: string };
type SectionStatus = "pending" | "generating" | "done" | "error";

/** Drop a leading "(rekomendasi)" the model may prefix on the first option. */
function optionLabel(option: string) {
  return option.replace(/^\(\s*rekomendasi\s*\)\s*/i, "").trim();
}

// Waiting can last tens of seconds with no server events. Rotating phase labels
// (AiTyping) at each dead wait keep the screen visibly alive instead of a lone spinner.
const DRAFT_PHASES = [
  "Membaca ceritamu…",
  "Menyusun rencana & istilah…",
  "Menyiapkan kerangka 12 bagian…",
];
const FINISH_PHASES = ["Menyimpan rangkuman diskusi…", "Menyiapkan penyusunan PRD…"];
const REFINE_PHASES = ["Membaca bagian ini…", "Menulis ulang sesuai permintaanmu…"];

export function Editor({
  project,
  initialSections,
  initialMessages,
  aiReady,
  plan,
  discoveryDone,
}: {
  project: Project;
  initialSections: Record<string, string>;
  initialMessages: Message[];
  aiReady: boolean;
  plan: Plan | null;
  discoveryDone: boolean;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    initialMessages.map((m) => ({ role: m.role, content: m.content })),
  );
  const [chatInput, setChatInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [localDiscoveryDone, setLocalDiscoveryDone] = useState(false);
  const chatAbortRef = useRef<AbortController | null>(null);
  const finishingRef = useRef(false);

  const [sections, setSections] = useState<Record<string, string>>(initialSections);
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [openKeys, setOpenKeys] = useState<Set<string>>(new Set());

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState<Record<string, SectionStatus>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const prdAbortRef = useRef<AbortController | null>(null);
  const [draftStartedAt, setDraftStartedAt] = useState<number | null>(null);
  // "plan" = one-shot planning call still running (no section events yet);
  // "draft" = sections are streaming. Drives which indicator the PRD card shows.
  const [draftPhase, setDraftPhase] = useState<"plan" | "draft">("draft");

  const [refineInputs, setRefineInputs] = useState<Record<string, string>>({});
  const [refiningKey, setRefiningKey] = useState<string | null>(null);
  const [refineLive, setRefineLive] = useState("");

  // Local copy of the plan so a review's escalations reach DecisionPanel without a reload.
  const [planState, setPlanState] = useState<Plan | null>(plan);
  const [reviewing, setReviewing] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [review, setReview] = useState<ReviewSummary | null>(null);
  // Decision ids the latest review added, so the decision panel can mark them.
  const [newDecisionIds, setNewDecisionIds] = useState<string[]>([]);

  // Decisions the PRD does not reflect yet; reviewing before "Buat ulang" only re-reports them.
  const pending = pendingDecisions(planState);
  const hasContent = PRD_SECTIONS.some((s) => (sections[s.key] ?? "").trim());
  const doneCount = PRD_SECTIONS.filter((s) => progress[s.key] === "done").length;
  // Rough ETA: null until the first section lands (no rate to project from yet).
  const remainingMs = estimateRemainingMs(
    doneCount,
    PRD_SECTIONS.length,
    draftStartedAt === null ? 0 : Date.now() - draftStartedAt,
  );

  // Discovery: each assistant turn is one JSON object; the last one is the current question.
  const assistantTurns = messages.filter((m) => m.role === "assistant").length;
  const firstAssistant = messages.findIndex((m) => m.role === "assistant");
  // Questions already answered (the initial idea description is not one). +1 = the one on screen.
  const askedCount =
    firstAssistant === -1
      ? 0
      : messages.slice(firstAssistant).filter((m) => m.role === "user").length;
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const discoveryTurn =
    lastAssistant && !streaming ? parseDiscoveryTurn(lastAssistant.content) : null;
  const discoveryComplete = discoveryDone || localDiscoveryDone || hasContent;
  // Without AI there is nothing to ask, so skip the card and show the manual editor.
  const showDiscovery = !discoveryComplete && aiReady;

  const startedRef = useRef(false);
  const discoveryStartedRef = useRef(false);
  // Auto-draft once on first visit to a discovery-done project with nothing written.
  // The ref guard prevents a second run on remount (StrictMode) or after a write.
  useEffect(() => {
    if (shouldAutoRun(hasContent, aiReady, startedRef.current, discoveryDone)) {
      startedRef.current = true;
      void runPrd(false);
    }
    if (
      !discoveryDone &&
      !hasContent &&
      aiReady &&
      !messages.some((m) => m.role === "assistant") &&
      !discoveryStartedRef.current
    ) {
      discoveryStartedRef.current = true;
      void streamDiscovery();
    }
    // Intentionally mount-only: runPrd/streamDiscovery read first-render state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // End discovery as soon as the AI says it is done or the question cap is reached.
  useEffect(() => {
    if (discoveryComplete || streaming || !aiReady) return;
    // Cap fires one turn after the 8th question, so the user actually answers
    // all DISCOVERY_MAX questions before hand-off.
    if (discoveryTurn?.done || assistantTurns > DISCOVERY_MAX) void finishDiscovery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discoveryTurn?.done, assistantTurns, streaming, discoveryComplete, aiReady]);

  // Stream one discovery turn. With `text` the user answer is persisted first and
  // the next question streams back; without it (mount) question 1 is fetched.
  async function streamDiscovery(text?: string) {
    if (streaming || finishingRef.current) return;
    if (!aiReady) {
      toast.error("AI belum diatur. Buka AI Settings di halaman utama dulu.");
      return;
    }
    setChatInput("");
    setMessages((c) => [
      ...c,
      ...(text ? [{ role: "user" as const, content: text }] : []),
      { role: "assistant" as const, content: "" },
    ]);
    setStreaming(true);

    const ac = new AbortController();
    chatAbortRef.current = ac;
    try {
      const res = await fetch("/api/discovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          text ? { projectId: project.id, message: text } : { projectId: project.id },
        ),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "Gagal menghubungi AI");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        setMessages((c) => {
          const n = [...c];
          n[n.length - 1] = { role: "assistant", content: full };
          return n;
        });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // Aborted by "Cukup, lanjut" — that path runs the draft, so stay quiet.
        if (!finishingRef.current) toast.info("Dihentikan.");
      } else {
        toast.error(err instanceof Error ? err.message : "Gagal menghubungi AI");
      }
      // Drop the empty assistant placeholder so no blank bubble lingers.
      setMessages((c) =>
        c[c.length - 1]?.role === "assistant" && !c[c.length - 1].content ? c.slice(0, -1) : c,
      );
    } finally {
      setStreaming(false);
      chatAbortRef.current = null;
    }
  }

  function sendAnswer(text: string) {
    const t = text.trim();
    if (!t || streaming || finishingRef.current) return;
    void streamDiscovery(t);
  }

  // Hand off to the draft: mark discovery done, then run the plan → parallel draft.
  async function finishDiscovery() {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setFinishing(true);
    chatAbortRef.current?.abort();
    try {
      await finishDiscoveryAction(project.id);
    } catch {
      toast.error("Gagal mengakhiri diskusi. Coba lagi.");
      finishingRef.current = false;
      setFinishing(false);
      return;
    }
    setLocalDiscoveryDone(true);
    void runPrd(false);
  }

  function startPrd() {
    if (!aiReady) {
      toast.error("AI belum diatur. Buka AI Settings di halaman utama dulu.");
      return;
    }
    if (hasContent) setConfirmOpen(true);
    else void runPrd(false);
  }

  async function runPrd(force: boolean) {
    if (!aiReady) {
      toast.error("AI belum diatur. Buka AI Settings di halaman utama dulu.");
      return;
    }
    setConfirmOpen(false);
    setGenerating(true);
    setDraftStartedAt(Date.now());
    setDraftPhase("plan");
    setProgress(Object.fromEntries(PRD_SECTIONS.map((s) => [s.key, "pending" as SectionStatus])));

    const ac = new AbortController();
    prdAbortRef.current = ac;
    let completed = false;
    let failed = false;
    let written = 0;
    try {
      const res = await fetch("/api/prd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id, force }),
        signal: ac.signal,
      });
      if (res.status === 409) {
        const j = (await res.json().catch(() => ({}))) as { reason?: string };
        if (j.reason === "discovery") {
          // Discussion not finished yet — the guard in the route blocked the draft.
          toast.info("Selesaikan diskusi dulu");
          return;
        }
        // Content already exists (legacy rows or an aborted run that persisted
        // sections). Surface the overwrite confirm instead of a bare error.
        setConfirmOpen(true);
        toast.info("PRD sudah ada. Konfirmasi untuk menimpanya.");
        return;
      }
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "Gagal membuat PRD");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const { events, remainder } = parseSSERecords(buffer);
        buffer = remainder;
        for (const { event: evt, data: raw } of events) {
          const data = JSON.parse(raw) as { key?: string; written?: number; message?: string };
          const key = data.key;
          if (evt === "section_start" && key) {
            setDraftPhase("draft");
            setProgress((p) => ({ ...p, [key]: "generating" }));
          } else if (evt === "section_done" && key) {
            setProgress((p) => ({ ...p, [key]: "done" }));
          } else if (evt === "error") {
            // Section errors map onto their card; the plan-phase error (key
            // "plan") has no card — surface it as a toast, not a phantom entry.
            if (key && PRD_SECTIONS.some((s) => s.key === key)) {
              setProgress((p) => ({ ...p, [key]: "error" }));
            } else {
              failed = true;
              toast.error(data.message ?? "Gagal membuat PRD");
            }
          } else if (evt === "done") {
            written = data.written ?? 0;
          }
        }
      }
      completed = true;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.info("Pembuatan PRD dibatalkan.");
      } else {
        toast.error(err instanceof Error ? err.message : "Gagal membuat PRD");
      }
    } finally {
      setGenerating(false);
      prdAbortRef.current = null;
    }

    if (completed) {
      if (failed) {
        // The failure was already surfaced as a toast; skip the success line.
      } else if (written > 0) {
        toast.success(`PRD selesai: ${written} bagian dibuat.`);
      } else {
        toast.info("Tidak ada bagian baru yang dibuat.");
      }
      // Reload only after a real write. A failed or zero-write run leaves
      // hasContent false, so reloading would re-trigger auto-run into a loop.
      if (!failed && written > 0) {
        // Server has persisted every section; reload to hydrate from the DB.
        window.location.reload();
      }
    }
  }

  function updateSection(key: string, value: string) {
    setSections((s) => ({ ...s, [key]: value }));
    setDirtyKeys((d) => new Set(d).add(key));
  }

  function toggleSection(key: string) {
    setOpenKeys((k) => {
      const n = new Set(k);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  }

  async function persistSection(key: string) {
    setSavingKey(key);
    try {
      await saveSectionAction(project.id, key, sections[key] ?? "");
      setDirtyKeys((d) => {
        const n = new Set(d);
        n.delete(key);
        return n;
      });
      toast.success("Bagian disimpan.");
    } catch {
      toast.error("Gagal menyimpan. Coba lagi.");
    } finally {
      setSavingKey(null);
    }
  }

  async function refineSection(key: string) {
    const instruction = (refineInputs[key] ?? "").trim();
    if (!instruction || refiningKey) return;
    if (!aiReady) {
      toast.error("AI belum diatur. Buka AI Settings di halaman utama dulu.");
      return;
    }
    setRefiningKey(key);
    setRefineLive("");
    const ac = new AbortController();
    let buf = "";
    let settled = false;
    try {
      const res = await fetch("/api/prd/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id, key, instruction }),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "Gagal meminta perubahan");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const { events, remainder } = parseSSERecords(buffer);
        buffer = remainder;
        for (const { event: evt, data: raw } of events) {
          const data = JSON.parse(raw) as { key?: string; text?: string; message?: string };
          if (evt === "chunk") {
            buf += data.text ?? "";
            setRefineLive(buf);
          } else if (evt === "section_done" && data.key === key) {
            settled = true;
          } else if (evt === "error") {
            throw new Error(data.message ?? "Gagal meminta perubahan");
          }
        }
      }
      if (settled) {
        // The server persisted the section; hydrate it from the streamed body.
        const content = extractContent(buf);
        if (content) setSections((s) => ({ ...s, [key]: content }));
        setDirtyKeys((d) => {
          const n = new Set(d);
          n.delete(key);
          return n;
        });
        setRefineInputs((r) => ({ ...r, [key]: "" }));
        toast.success("Bagian diperbarui oleh AI.");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.info("Dihentikan.");
      } else {
        toast.error(err instanceof Error ? err.message : "Gagal meminta perubahan");
      }
    } finally {
      setRefiningKey(null);
      setRefineLive("");
    }
  }

  // Scroll the user to the decision panel without forcing its Ubah mode: the
  // collapsed panel already lists each decision and its recommendation.
  function scrollToDecisions() {
    const first = newDecisionIds[0];
    const el =
      (first && document.getElementById(`keputusan-${first}`)) || document.getElementById("keputusan");
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  // Open a section card and bring it into view, so a review finding can be read
  // next to the text it is about.
  function jumpToSection(key: string) {
    setOpenKeys((k) => new Set(k).add(key));
    requestAnimationFrame(() => {
      const el = document.getElementById(`bagian-${key}`);
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
  }

  // Review the whole PRD once: the route persists the fixes and merges escalations
  // into the plan. The response carries each fix's exact `before` for undo.
  async function reviewPrd() {
    if (reviewing) return;
    setReviewing(true);
    try {
      const res = await fetch("/api/prd/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id }),
      });
      const j = (await res.json().catch(() => ({}))) as ReviewSummary & { error?: string };
      if (!res.ok || !j.applied) throw new Error(j.error ?? "Review PRD gagal");
      setSections((s) => {
        const next = { ...s };
        for (const f of j.applied) next[f.key] = f.after;
        return next;
      });
      const known = new Set((planState?.decisions ?? []).map((d) => d.id));
      setNewDecisionIds(j.decisions.filter((d) => !known.has(d.id)).map((d) => d.id));
      setPlanState((p) => (p ? { ...p, decisions: j.decisions } : p));
      setReview(j);
      toast.success(`${j.applied.length} dirapikan · ${j.escalated} perlu keputusanmu`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Review PRD gagal");
    } finally {
      setReviewing(false);
    }
  }

  async function undoReview() {
    if (!review || review.applied.length === 0) return;
    // Reverse only the review's own change: a section the user edited or refined
    // after the review no longer holds `after`, so leave it exactly as it is.
    const revertible = review.applied.filter((f) => (sections[f.key] ?? "") === f.after);
    const kept = review.applied.length - revertible.length;
    if (revertible.length === 0) {
      setReview(null);
      toast.info("Tidak ada yang dibatalkan karena semua bagian yang di-review sudah kamu edit.");
      return;
    }
    try {
      for (const f of revertible) await saveSectionAction(project.id, f.key, f.before);
      setSections((s) => {
        const next = { ...s };
        for (const f of revertible) next[f.key] = f.before;
        return next;
      });
      setReview(null);
      toast.success(
        kept
          ? `Perbaikan dibatalkan. ${kept} bagian dibiarkan karena sudah kamu edit.`
          : "Perbaikan dibatalkan.",
      );
    } catch {
      toast.error("Gagal membatalkan perbaikan.");
    }
  }

  const cleanRefineLive = refineLive
    .replace(/<\/?content>/g, "")
    .replace(/^```[a-z]*\n?/i, "")
    .trim();

  return (
    <main
      className={cn(
        "animate-fade-up mx-auto w-full flex-1 px-4 py-8 sm:px-6",
        reviewOpen ? "max-w-7xl" : "max-w-5xl",
      )}
    >
      <header className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/" />}>
            <ArrowLeft data-icon="inline-start" />
            Semua proyek
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {!showDiscovery && hasContent && (
              <Button
                variant="default"
                size="sm"
                className="aria-expanded:ring-3 aria-expanded:ring-primary/30"
                onClick={() => setReviewOpen((o) => !o)}
                aria-expanded={reviewOpen}
                aria-controls="panel-tinjau"
              >
                {reviewing ? <Loader2 className="animate-spin" /> : <Search data-icon="inline-start" />}
                AI Review
                {review && !reviewing && review.applied.length + review.escalated + review.notes.length > 0 && (
                  <Badge className="ml-0.5 bg-primary-foreground text-primary tabular-nums">
                    {review.applied.length + review.escalated + review.notes.length}
                  </Badge>
                )}
              </Button>
            )}
            <Dialog>
              <DialogTrigger render={<Button variant="outline" size="sm" aria-label="Cara pakai hasil download" />}>
                <CircleHelp data-icon="inline-start" />
                Cara pakai hasilnya
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-heading">Cara pakai hasil download</DialogTitle>
                  <DialogDescription>
                    Panduan singkat menyerahkan PRD ini ke AI coding agent. Panduan lengkap ikut di
                    dalam ZIP sebagai CARA_PAKAI.md.
                  </DialogDescription>
                </DialogHeader>
                <ol className="list-decimal space-y-2.5 pl-5 text-sm text-muted-foreground">
                  <li>
                    <span className="font-medium text-foreground">Download & extract</span>, lalu taruh
                    semua file di folder utama proyekmu.
                  </li>
                  <li>
                    <span className="font-medium text-foreground">Buka AI coding agent</span> di
                    folder itu (Claude Code, Cursor, dll). Agent otomatis membaca AGENTS.md.
                  </li>
                  <li>
                    <span className="font-medium text-foreground">Minta satu fitur dulu</span>,
                    bukan semuanya sekaligus. Setelah selesai, cek, baru lanjut ke fitur berikutnya.
                  </li>
                  <li>
                    <span className="font-medium text-foreground">Meleset? Tunjuk dokumen</span>, misalnya
                    bagian Acceptance Scenarios dan Success Criteria di PRD.md.
                  </li>
                  <li>
                    <span className="font-medium text-foreground">Kebutuhan berubah?</span> Ubah
                    di Specly, download ulang, lalu beri tahu agent.
                  </li>
                </ol>
                <DialogFooter>
                  <DialogClose render={<Button variant="cta" />}>Mengerti</DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<a href={`/api/export?project=${project.id}`} />}
            >
              <Download data-icon="inline-start" />
              Download ZIP
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<a href={`/api/export?project=${project.id}&file=prd`} />}
            >
              <FileText data-icon="inline-start" />
              Download PRD.md
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<a href={`/api/export?project=${project.id}&file=onboarding`} />}
            >
              <FileText data-icon="inline-start" />
              Download AGENTS.md
            </Button>
          </div>
        </div>
        <h1 className="font-heading text-3xl font-bold">{project.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ceritakan idemu, jawab beberapa pertanyaan singkat, lalu PRD disusun otomatis. Cek
          keputusan dan isinya di bawah, buat ulang atau edit bila perlu, lalu download.
        </p>
      </header>

      <div
        className={cn(
          "grid gap-6",
          reviewOpen && !showDiscovery && "lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start",
        )}
      >
        {reviewOpen && !showDiscovery && (
          <div id="panel-tinjau" className="lg:sticky lg:top-20 lg:order-2 lg:self-start">
            <ReviewPanel
              reviewing={reviewing}
              review={review}
              dirtyCount={dirtyKeys.size}
              onStart={() => void reviewPrd()}
              onUndo={() => void undoReview()}
              onClose={() => setReviewOpen(false)}
              onJumpToSection={jumpToSection}
              onJumpToDecisions={scrollToDecisions}
              pendingCount={pending.length}
              rebuilding={generating}
              onRebuild={() => void runPrd(true)}
            />
          </div>
        )}
      <div className="grid min-w-0 gap-6 lg:order-1">
        {showDiscovery ? (
          <Card className="border-primary/30">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 font-heading text-lg">
                <Bot className="size-5 text-primary" aria-hidden="true" />
                Kenalan dulu, yuk
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                AI mengajukan beberapa pertanyaan singkat dengan saran bawaan. Jawab seadanya atau
                ambil sarannya; kamu bisa berhenti kapan saja.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
                  Pertanyaan {Math.min(askedCount + 1, DISCOVERY_MAX)} · maks {DISCOVERY_MAX}
                </span>
                <Progress
                  value={(Math.min(askedCount + 1, DISCOVERY_MAX) / DISCOVERY_MAX) * 100}
                  className="h-1.5"
                  aria-label="Progres diskusi"
                />
              </div>

              <div className="min-h-16 space-y-3" aria-live="polite">
                {discoveryTurn?.say && (
                  <p className="text-sm whitespace-pre-wrap">{discoveryTurn.say}</p>
                )}
                {discoveryTurn?.question ? (
                  <div className="space-y-2">
                    <p className="font-medium">{discoveryTurn.question.text}</p>
                    <div
                      className="flex flex-wrap gap-2"
                      role="group"
                      aria-label={discoveryTurn.question.text}
                    >
                      {discoveryTurn.question.options.map((opt, i) => (
                        <Button
                          key={`${i}-${opt}`}
                          type="button"
                          size="sm"
                          variant={i === 0 ? "default" : "outline"}
                          disabled={streaming || finishing}
                          onClick={() => sendAnswer(optionLabel(opt))}
                        >
                          {i === 0 && <Check data-icon="inline-start" />}
                          {optionLabel(opt)}
                          {i === 0 && (
                            <span className="rounded-full bg-primary-foreground/20 px-1.5 text-[0.65rem] font-medium">
                              Rekomendasi
                            </span>
                          )}
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : (
                  streaming && <AiTyping />
                )}
              </div>

              <div className="flex items-end gap-2">
                <Textarea
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendAnswer(chatInput);
                    }
                  }}
                  placeholder="Tulis jawabanmu... (Enter = kirim, Shift+Enter = baris baru)"
                  disabled={streaming || finishing}
                  aria-label="Jawaban untuk AI"
                  className="min-h-20"
                  rows={2}
                />
                <Button
                  variant="cta"
                  onClick={() => sendAnswer(chatInput)}
                  disabled={streaming || finishing || !chatInput.trim()}
                  className="shrink-0"
                >
                  {streaming ? <Loader2 className="animate-spin" /> : <Send />}
                  <span className="sr-only">Kirim jawaban</span>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void finishDiscovery()}
                  disabled={finishing}
                >
                  {finishing && <Loader2 className="animate-spin" />}
                  Cukup, lanjut
                </Button>
                <span className="text-xs text-muted-foreground">
                  Lewati sisa pertanyaan dan susun PRD sekarang.
                </span>
              </div>

              {finishing && (
                <div className="rounded-lg border border-border bg-muted/40 p-3" role="status">
                  <AiTyping phases={FINISH_PHASES} interval={2600} />
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 font-heading text-lg">
                <Sparkles className="size-5 text-primary" aria-hidden="true" />
                PRD
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {aiReady
                  ? "Sesuaikan keputusan di bawah, lalu buat ulang PRD bila perlu."
                  : "AI belum diatur. Buka AI Settings di halaman utama supaya PRD bisa disusun otomatis."}
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-start gap-2">
                <Button variant="cta" onClick={startPrd} disabled={generating || streaming}>
                  {generating ? <Loader2 className="animate-spin" /> : <Sparkles data-icon="inline-start" />}
                  {generating ? "Membuat PRD..." : hasContent ? "Buat ulang" : "Buat PRD"}
                </Button>
                {generating && (
                  <Button variant="outline" onClick={() => prdAbortRef.current?.abort()}>
                    Batal
                  </Button>
                )}
              </div>

              {generating && draftPhase === "plan" && (
                <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3" role="status">
                  <AiTyping phases={DRAFT_PHASES} interval={3000} />
                  <p className="text-xs text-muted-foreground">
                    Menyusun gambaran besar dulu. 12 bagian PRD menyusul satu per satu.
                  </p>
                </div>
              )}

              {generating && draftPhase === "draft" && (
                <div className="space-y-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2 font-medium">
                        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
                        Membuat PRD…
                      </span>
                      <span className="tabular-nums text-muted-foreground" aria-live="polite">
                        {doneCount}/{PRD_SECTIONS.length} bagian
                        <span aria-hidden="true"> · </span>
                        {remainingMs === null
                          ? "memperkirakan…"
                          : `perkiraan ~${Math.ceil(remainingMs / 1000)}s tersisa`}
                      </span>
                    </div>
                    <Progress
                      value={(doneCount / PRD_SECTIONS.length) * 100}
                      aria-label="Progres pembuatan PRD"
                    />
                  </div>
                  <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border p-3 text-sm">
                    {PRD_SECTIONS.map((s) => {
                      const status = progress[s.key];
                      return (
                        <div
                          key={s.key}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-md px-2 py-1 transition-colors",
                            status === "generating" && "bg-muted",
                          )}
                        >
                          <span
                            className={cn(
                              "truncate",
                              status === "generating"
                                ? "font-medium text-foreground"
                                : "text-muted-foreground",
                            )}
                          >
                            {s.title}
                          </span>
                          {status === "done" ? (
                            <Badge variant="default" className="shrink-0 text-xs">
                              ✓
                            </Badge>
                          ) : status === "error" ? (
                            <Badge variant="destructive" className="shrink-0 text-xs">
                              !
                            </Badge>
                          ) : (
                            <>
                              <span
                                className="h-3 w-16 shrink-0 rounded-full bg-gradient-to-r from-muted via-primary/25 to-muted motion-safe:animate-pulse"
                                aria-hidden="true"
                              />
                              {status === "generating" && (
                                <span className="sr-only">Sedang dibuat</span>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {!showDiscovery && (
          <DecisionPanel
            plan={planState}
            projectId={project.id}
            onRerun={() => void runPrd(true)}
            newIds={newDecisionIds}
            pendingIds={pending.map((d) => d.id)}
            onSaved={(decisions) => setPlanState((p) => (p ? { ...p, decisions } : p))}
          />
        )}

        {!showDiscovery && (
          <section className="space-y-4">
          <div>
            <h2 className="font-heading text-xl font-bold">Preview PRD</h2>
            <p className="text-sm text-muted-foreground">
              12 bagian PRD. Tekan Edit untuk mengubah isinya, lalu simpan.
            </p>
          </div>
          {PRD_SECTIONS.map((s) => {
            const value = sections[s.key] ?? "";
            const filled = value.trim().length > 0;
            const open = openKeys.has(s.key);
            const preview = value.trim().split("\n").find((l) => l.trim()) ?? "";
            return (
              <Card key={s.key} id={`bagian-${s.key}`} className="scroll-mt-20">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="font-heading text-base">{s.title}</CardTitle>
                      <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                        {open || !filled ? s.hint : preview}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {review?.applied.some((f) => f.key === s.key) && (
                        <Badge variant="outline" className="text-xs">
                          Dirapikan
                        </Badge>
                      )}
                      <Badge variant={filled ? "secondary" : "outline"} className="text-xs">
                        {filled ? "Terisi" : "Belum diisi"}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleSection(s.key)}
                        aria-expanded={open}
                      >
                        {open ? "Tutup" : "Edit"}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                {open && (
                  <CardContent className="space-y-2">
                    <Textarea
                      value={value}
                      onChange={(e) => updateSection(s.key, e.target.value)}
                      placeholder={s.hint}
                      className="min-h-40 max-h-[70vh] font-mono text-sm"
                      aria-label={`Isi bagian ${s.title}`}
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        variant="cta"
                        size="sm"
                        onClick={() => void persistSection(s.key)}
                        disabled={savingKey === s.key || !dirtyKeys.has(s.key)}
                      >
                        {savingKey === s.key ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <Save data-icon="inline-start" />
                        )}
                        {savingKey === s.key ? "Menyimpan..." : "Simpan"}
                      </Button>
                      {dirtyKeys.has(s.key) && (
                        <span className="text-xs text-muted-foreground">Ada perubahan belum disimpan.</span>
                      )}
                    </div>
                    <div className="flex items-end gap-2 pt-1">
                      <Input
                        value={refineInputs[s.key] ?? ""}
                        onChange={(e) =>
                          setRefineInputs((r) => ({ ...r, [s.key]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void refineSection(s.key);
                          }
                        }}
                        placeholder="Minta ubah lewat AI... (mis. buat lebih ringkas)"
                        disabled={refiningKey === s.key}
                        aria-label={`Instruksi AI untuk bagian ${s.title}`}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void refineSection(s.key)}
                        disabled={
                          refiningKey === s.key || !(refineInputs[s.key] ?? "").trim()
                        }
                        className="shrink-0"
                      >
                        {refiningKey === s.key ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <Sparkles data-icon="inline-start" />
                        )}
                        Minta ubah
                      </Button>
                    </div>
                    {refiningKey === s.key && !cleanRefineLive && (
                      <AiTyping phases={REFINE_PHASES} interval={2400} />
                    )}
                    {refiningKey === s.key && cleanRefineLive && (
                      <pre className="max-h-40 overflow-y-auto rounded-lg border border-border p-2 text-xs whitespace-pre-wrap text-muted-foreground">
                        {cleanRefineLive}
                      </pre>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
          </section>
        )}

        <p className="text-sm text-muted-foreground">
          Semua dokumen di-download sebagai Markdown, format yang bisa dibaca AI coding agent mana pun.
        </p>
      </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Timpa PRD yang ada?</DialogTitle>
            <DialogDescription>
              Proyek ini sudah punya isi PRD. Membuat ulang akan menimpa semua 12 bagian dengan
              hasil AI terbaru dari percakapanmu.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Batal</DialogClose>
            <Button variant="cta" onClick={() => void runPrd(true)}>
              Ya, buat ulang
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </main>
  );
}
