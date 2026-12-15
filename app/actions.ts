"use server";

import { revalidatePath } from "next/cache";
import {
  addMessage,
  createProject,
  deleteOwnedProject,
  getAiConfig,
  getLocalUser,
  getOwnedProject,
  getPlan,
  listProjects,
  markDiscoveryDone,
  mergeAiConfig,
  saveAiConfig,
  savePlan,
  saveSection,
  toAiConfigView,
} from "@/lib/db";
import type { AiConfigView, Project } from "@/lib/db";
import { endSession, getSessionUser, passwordRequired, startSession } from "@/lib/auth";
import { passwordMatches } from "@/lib/auth-crypto";
import { deriveTitle } from "@/lib/prd";
import { PRD_SECTIONS } from "@/lib/prompts";
import { minimalPlan, normalizeDecisions, type Decision } from "@/lib/plan";

// --- Access password (only when SPECLY_PASSWORD is set) ---

/** Returns false on a wrong password: a thrown error would be masked in production. */
export async function unlockAction(password: string): Promise<boolean> {
  if (!passwordRequired()) return true;
  if (!passwordMatches(password, process.env.SPECLY_PASSWORD ?? "")) return false;
  await startSession(getLocalUser().id);
  return true;
}

export async function logoutAction(): Promise<void> {
  await endSession();
}

// --- Config (BYOK) ---

export async function fetchAiConfigAction(): Promise<AiConfigView> {
  const user = await getSessionUser();
  if (!user) throw new Error("Silakan login dulu");
  // Client-safe view: never returns the API key (only whether one is set).
  return toAiConfigView(getAiConfig(user.id));
}

export async function saveAiConfigAction(
  config: AiConfigView & { api_key?: string },
): Promise<void> {
  const user = await getSessionUser();
  if (!user) throw new Error("Silakan login dulu");
  const baseUrl = config.base_url.trim();
  if (!baseUrl) throw new Error("Base URL wajib diisi");
  if (!/^https?:\/\//i.test(baseUrl)) {
    throw new Error("Base URL harus diawali http:// atau https://");
  }
  // An empty api_key means "keep the stored key" — the browser never held it.
  saveAiConfig(user.id, mergeAiConfig(getAiConfig(user.id), { ...config, base_url: baseUrl }));
}

// --- Projects (scoped to the signed-in user) ---

export async function createProjectAction(title: string, description?: string): Promise<Project> {
  const user = await getSessionUser();
  if (!user) throw new Error("Silakan login dulu");
  const desc = description?.trim() ?? "";
  if (!desc) throw new Error("Ceritakan dulu idemu");
  const t = title.trim() || deriveTitle(desc);
  if (!t) throw new Error("Judul wajib diisi");
  const project = createProject(user.id, t);
  addMessage(project.id, "user", desc);
  revalidatePath("/");
  return project;
}

export async function deleteProjectAction(id: number): Promise<void> {
  const user = await getSessionUser();
  if (!user) throw new Error("Silakan login dulu");
  deleteOwnedProject(user.id, id);
  revalidatePath("/");
}

export async function saveSectionAction(
  projectId: number,
  key: string,
  contentMd: string,
): Promise<void> {
  const user = await getSessionUser();
  if (!user) throw new Error("Silakan login dulu");
  if (!getOwnedProject(user.id, projectId)) throw new Error("Proyek tidak ditemukan");
  if (!PRD_SECTIONS.some((s) => s.key === key)) throw new Error("Bagian tidak dikenal");
  saveSection(projectId, key, contentMd);
}

export async function finishDiscoveryAction(projectId: number): Promise<void> {
  const user = await getSessionUser();
  if (!user) throw new Error("Silakan login dulu");
  if (!getOwnedProject(user.id, projectId)) throw new Error("Proyek tidak ditemukan");
  markDiscoveryDone(projectId);
}

export async function saveDecisionsAction(
  projectId: number,
  decisions: Decision[],
): Promise<void> {
  const user = await getSessionUser();
  if (!user) throw new Error("Silakan login dulu");
  if (!getOwnedProject(user.id, projectId)) throw new Error("Proyek tidak ditemukan");
  savePlan(projectId, {
    ...(getPlan(projectId) ?? minimalPlan()),
    decisions: normalizeDecisions(decisions),
  });
}

export async function listProjectsAction(): Promise<Project[]> {
  const user = await getSessionUser();
  if (!user) return [];
  return listProjects(user.id);
}
