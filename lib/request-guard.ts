/**
 * Specly normally runs without a login, so the browser is the only thing between
 * its data and any other website the user has open. This guard refuses requests
 * that another site caused, and requests that reach a personal install under a
 * foreign host name (DNS rebinding).
 */

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export type GuardRequest = { method: string; pathname: string; headers: Headers };
export type GuardEnv = { HOSTNAME?: string; SPECLY_PASSWORD?: string };

function hostnameOf(host: string): string {
  try {
    return new URL(`http://${host}`).hostname;
  } catch {
    return "";
  }
}

export function isAllowedRequest(req: GuardRequest, env: GuardEnv): boolean {
  const host = req.headers.get("host") ?? "";

  // Bound to loopback without a password = personal install (npx, desktop).
  // Hosted installs keep their own host name.
  const personal = LOOPBACK.has(env.HOSTNAME ?? "") && !env.SPECLY_PASSWORD;
  if (personal && !LOOPBACK.has(hostnameOf(host))) return false;

  const site = req.headers.get("sec-fetch-site");
  if (site) {
    // "same-site" is refused too: every localhost port counts as the same site.
    if (site === "same-origin" || site === "none") return true;
    // Following a link to a Specly page is fine; API routes and iframes are not.
    return (
      req.method === "GET" &&
      req.headers.get("sec-fetch-mode") === "navigate" &&
      req.headers.get("sec-fetch-dest") === "document" &&
      !req.pathname.startsWith("/api/")
    );
  }

  // Browsers omit Sec-Fetch-* on plain http outside localhost; fall back to Origin.
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host || originHost === req.headers.get("x-forwarded-host");
  } catch {
    return false; // "null" (sandboxed iframe, file://) or malformed
  }
}
