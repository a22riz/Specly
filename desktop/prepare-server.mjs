// Copies the Next.js standalone build into desktop/server, the folder the
// installer ships. Run `npm run build` in the repo root first.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const standalone = path.join(root, ".next", "standalone");
const out = path.join(here, "server");

if (!fs.existsSync(path.join(standalone, "server.js"))) {
  console.error("Build Next.js dulu: jalankan `npm run build` di folder utama.");
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(standalone, out, { recursive: true });
fs.cpSync(path.join(root, ".next", "static"), path.join(out, ".next", "static"), { recursive: true });
fs.cpSync(path.join(root, "public"), path.join(out, "public"), { recursive: true });

// The tracer copies only this machine's better-sqlite3 binary. Ship every
// prebuilt one (N-API, so they load in Electron's Node without a rebuild).
fs.cpSync(
  path.join(root, "node_modules", "better-sqlite3", "prebuilds"),
  path.join(out, "node_modules", "better-sqlite3", "prebuilds"),
  { recursive: true },
);

// Never ship a local database or secret, whatever the tracer picked up.
for (const p of ["data", ".env", ".env.local", ".env.production"]) {
  fs.rmSync(path.join(out, p), { recursive: true, force: true });
}

console.log("Server Specly siap di desktop/server");
