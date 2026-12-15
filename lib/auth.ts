import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getLocalUser } from "./db";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_S,
  createSessionToken,
  parseSessionToken,
} from "./auth-crypto";

/**
 * Specly is single-user. On a personal machine there is no login at all; when
 * SPECLY_PASSWORD is set (someone hosts it on a server) every page and API
 * route sits behind that one password.
 */
export type SessionUser = { id: number };

export function passwordRequired(): boolean {
  return Boolean(process.env.SPECLY_PASSWORD);
}

export async function startSession(userId: number) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  // Sessions depend on wall-clock expiry — opt out of prerendering entirely.
  await connection();
  const local = getLocalUser();
  if (!passwordRequired()) return { id: local.id };
  const userId = parseSessionToken((await cookies()).get(SESSION_COOKIE_NAME)?.value);
  return userId === local.id ? { id: local.id } : null;
}

/** Page guard — redirects to the password page when one is configured. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");
  return user;
}
