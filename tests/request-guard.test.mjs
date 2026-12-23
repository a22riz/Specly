import assert from "node:assert/strict";
import { isAllowedRequest } from "../lib/request-guard.ts";

const PERSONAL = { HOSTNAME: "127.0.0.1", SPECLY_PASSWORD: "" };
const HOSTED = { HOSTNAME: "0.0.0.0", SPECLY_PASSWORD: "x" };
const check = (headers, { env = PERSONAL, method = "GET", pathname = "/api/export" } = {}) =>
  isAllowedRequest(
    { method, pathname, headers: new Headers({ host: "127.0.0.1:3737", ...headers }) },
    env,
  );

// The app itself, a typed URL, and non-browser clients (health checks).
assert.equal(check({ "sec-fetch-site": "same-origin" }, { method: "POST" }), true);
assert.equal(check({ "sec-fetch-site": "none", "sec-fetch-mode": "navigate" }), true);
assert.equal(check({}), true);
assert.equal(check({ host: "localhost:3737" }), true);
assert.equal(check({ host: "[::1]:3737" }), true);

// Another site, or another app on a different localhost port.
for (const site of ["cross-site", "same-site"]) {
  assert.equal(check({ "sec-fetch-site": site }, { method: "POST" }), false);
  assert.equal(check({ "sec-fetch-site": site, "sec-fetch-mode": "no-cors" }), false);
}

// A link from another site may open a page, but not the API and not in an iframe.
const link = { "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate", "sec-fetch-dest": "document" };
assert.equal(check(link, { pathname: "/projects/1" }), true);
assert.equal(check(link, { pathname: "/projects/1", method: "POST" }), false);
assert.equal(check(link), false);
assert.equal(check({ ...link, "sec-fetch-dest": "iframe" }, { pathname: "/" }), false);

// Without Sec-Fetch-*, Origin decides.
assert.equal(check({ origin: "http://127.0.0.1:3737" }, { method: "POST" }), true);
assert.equal(check({ origin: "https://evil.example" }, { method: "POST" }), false);
assert.equal(check({ origin: "null" }, { method: "POST" }), false);

// DNS rebinding: foreign host name on a personal install.
assert.equal(check({ host: "evil.example:3737", "sec-fetch-site": "same-origin" }), false);
assert.equal(check({ host: "127.0.0.1.evil.example" }), false);

// Hosted installs keep working under their own domain, also behind a proxy.
assert.equal(check({ host: "specly.example", "sec-fetch-site": "same-origin" }, { env: HOSTED }), true);
assert.equal(
  check(
    { host: "specly:3000", "x-forwarded-host": "specly.example", origin: "https://specly.example" },
    { env: HOSTED, method: "POST" },
  ),
  true,
);
assert.equal(check({ host: "specly.example", "sec-fetch-site": "cross-site" }, { env: HOSTED }), false);

console.log("request-guard: ok");
