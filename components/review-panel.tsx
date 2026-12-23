"use client";

import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AiTyping } from "@/components/ai-typing";
import { PRD_SECTIONS } from "@/lib/prompts";
import type { Plan } from "@/lib/plan";

/** One applied fix from POST /api/prd/review; `before` is the exact prior text. */
export type ReviewApplied = {
  key: string;
  issue: string;
  rule: string;
  before: string;
  after: string;
  removed?: string;
};

/** The review route's response, typed directly — no casts. */
export type ReviewSummary = {
  applied: ReviewApplied[];
  escalated: number;
  notes: { section: string; weight: string; issue: string }[];
  decisions: Plan["decisions"];
  usage: { input: number; output: number };
};

const REVIEW_PHASES = [
  "Membaca seluruh PRD…",
  "Menyelaraskan istilah antar-bagian…",
  "Mencari keputusan yang masih menggantung…",
];

function sectionTitle(key: string) {
  return PRD_SECTIONS.find((s) => s.key === key)?.title;
}

/**
 * Side panel for the Goldfish review pass: explains it, starts it, and lists the
 * result next to the PRD so each finding can jump to the section it touches.
 */
export function ReviewPanel({
  reviewing,
  review,
  dirtyCount,
  onStart,
  onUndo,
  onClose,
  onJumpToSection,
  onJumpToDecisions,
  pendingCount,
  rebuilding,
  onRebuild,
}: {
  reviewing: boolean;
  review: ReviewSummary | null;
  dirtyCount: number;
  onStart: () => void;
  onUndo: () => void;
  onClose: () => void;
  onJumpToSection: (key: string) => void;
  onJumpToDecisions: () => void;
  /** Decisions the PRD does not reflect yet (see pendingDecisions). */
  pendingCount: number;
  rebuilding: boolean;
  onRebuild: () => void;
}) {
  const removed = review?.applied.filter((f) => f.removed).length ?? 0;

  return (
    <aside
      aria-labelledby="tinjau-title"
      className="space-y-4 rounded-xl border border-border bg-card p-4 text-sm lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id="tinjau-title" className="font-heading text-lg font-bold">
            AI Review
          </h2>
          <p className="mt-0.5 text-muted-foreground">
            AI membaca ulang ke-12 bagian, menyamakan istilah, membereskan isi yang bertentangan,
            dan menandai keputusan yang belum diambil.
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Tutup panel AI Review">
          <X aria-hidden="true" />
        </Button>
      </div>

      {reviewing && (
        <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3" role="status">
          <AiTyping phases={REVIEW_PHASES} interval={3200} />
          <p className="text-xs text-muted-foreground">
            Seluruh 12 bagian dibaca sekaligus, jadi ini bisa memakan waktu sebentar.
          </p>
        </div>
      )}

      {review && !reviewing && (
        <div className="space-y-5 border-t border-border pt-4">
          <p className="font-medium">
            {review.applied.length > 0
              ? `${review.applied.length} bagian sudah diubah langsung di PRD.`
              : "Isi PRD tidak diubah."}{" "}
            {review.escalated + review.notes.length > 0
              ? "Sisanya menunggu kamu, lihat di bawah."
              : "Tidak ada yang perlu kamu tindak lanjuti."}
          </p>

          <section className="space-y-2" aria-labelledby="tinjau-keputusan">
            <h3 id="tinjau-keputusan" className="flex items-baseline justify-between gap-2 font-medium">
              Perlu keputusanmu
              <span className="tabular-nums">{review.escalated}</span>
            </h3>
            {review.escalated > 0 ? (
              <>
                <p className="text-xs text-muted-foreground">
                  Pertanyaan baru yang ditambahkan ke panel Keputusan, sudah diisi rekomendasi AI.
                  Belum masuk ke PRD sampai kamu tekan Buat ulang.
                </p>
                <Button variant="outline" size="sm" onClick={onJumpToDecisions}>
                  Ke keputusan baru
                </Button>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Tidak ada pertanyaan baru.</p>
            )}
          </section>

          <section className="space-y-2" aria-labelledby="tinjau-catatan">
            <h3 id="tinjau-catatan" className="flex items-baseline justify-between gap-2 font-medium">
              Catatan
              <span className="tabular-nums">{review.notes.length}</span>
            </h3>
            {review.notes.length > 0 ? (
              <>
                <p className="text-xs text-muted-foreground">
                  Saran saja, tidak diubah otomatis. Klik nama bagian untuk membukanya, lalu
                  edit sendiri bila setuju.
                </p>
                <ul className="space-y-2">
                  {review.notes.map((n, i) => {
                    const title = sectionTitle(n.section);
                    return (
                      <li
                        key={`${n.section}-${i}`}
                        className="space-y-1 rounded-md border border-border px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          {title ? (
                            <button
                              type="button"
                              onClick={() => onJumpToSection(n.section)}
                              className="cursor-pointer rounded-sm text-left font-medium text-primary underline-offset-2 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                            >
                              {title}
                            </button>
                          ) : (
                            <span className="font-medium">Umum</span>
                          )}
                          <Badge variant="outline" className="shrink-0">
                            {n.weight === "medium" ? "penting" : "kecil"}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground">{n.issue}</p>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Tidak ada saran tambahan.</p>
            )}
          </section>

          <section className="space-y-2" aria-labelledby="tinjau-dirapikan">
            <h3 id="tinjau-dirapikan" className="flex items-baseline justify-between gap-2 font-medium">
              Dirapikan otomatis
              <span className="tabular-nums">{review.applied.length}</span>
            </h3>
            {review.applied.length > 0 ? (
              <>
                <p className="text-xs text-muted-foreground">
                  Sudah diubah langsung di PRD
                  {removed > 0 ? `, ${removed} di antaranya menghapus teks` : ""}. Buka tiap
                  perbaikan untuk melihat Sebelum dan Sesudah.
                </p>
                {review.applied.map((f, i) => (
                  <details key={`${f.key}-${i}`} className="rounded-md border border-border px-3 py-2">
                    <summary className="cursor-pointer rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
                      <span className="font-medium">{sectionTitle(f.key) ?? f.key}</span>
                      <span className="text-muted-foreground">: {f.issue}</span>
                    </summary>
                    <div className="space-y-2 pt-2">
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto px-0"
                        onClick={() => onJumpToSection(f.key)}
                      >
                        Buka bagian ini
                      </Button>
                      {f.rule && <p className="text-xs text-muted-foreground">{f.rule}</p>}
                      <p className="text-xs font-medium text-muted-foreground">Sebelum</p>
                      <pre className="max-h-32 overflow-y-auto rounded-md bg-muted p-2 text-xs whitespace-pre-wrap">
                        {f.before}
                      </pre>
                      <p className="text-xs font-medium text-muted-foreground">Sesudah</p>
                      <pre className="max-h-32 overflow-y-auto rounded-md bg-muted p-2 text-xs whitespace-pre-wrap">
                        {f.after}
                      </pre>
                      {f.removed && (
                        <p className="text-xs text-muted-foreground">Dihapus: {f.removed}</p>
                      )}
                    </div>
                  </details>
                ))}
                <Button variant="outline" size="sm" onClick={onUndo}>
                  Batalkan semua perbaikan
                </Button>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Tidak ada bagian yang diubah.</p>
            )}
          </section>
        </div>
      )}

      {!reviewing && (
        <div className={review ? "space-y-2 border-t border-border pt-4" : "space-y-2"}>
          {pendingCount > 0 && (
            <div className="space-y-2 rounded-lg border border-cta/40 bg-cta/5 p-3" role="note">
              <p className="font-medium">Buat ulang PRD dulu sebelum review</p>
              <p className="text-xs text-muted-foreground">
                {pendingCount} keputusan belum masuk ke isi PRD. Kalau review sekarang, AI akan
                melaporkan masalah yang sama lagi sebagai usulan baru. Buat ulang menyusun ulang
                ke-12 bagian dan menimpa edit manualmu.
              </p>
              <Button size="sm" onClick={onRebuild} disabled={rebuilding}>
                {rebuilding ? "Membuat ulang PRD…" : "Buat ulang sekarang"}
              </Button>
            </div>
          )}
          <Button
            variant={review || pendingCount > 0 ? "outline" : "default"}
            onClick={onStart}
            disabled={dirtyCount > 0}
            className="w-full"
          >
            <Search data-icon="inline-start" />
            {pendingCount > 0 ? "Tetap review" : review ? "Review lagi" : "Mulai review"}
          </Button>
          <p className="text-xs text-muted-foreground">
            {dirtyCount > 0
              ? `Simpan dulu ${dirtyCount} bagian yang belum tersimpan.`
              : "Memakai token AI. Bagian yang bermasalah langsung dirapikan, dan bisa kamu batalkan."}
            {review && dirtyCount === 0 && ` Review terakhir memakai ~${review.usage.input + review.usage.output} token.`}
          </p>
        </div>
      )}
    </aside>
  );
}
