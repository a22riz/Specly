// Fills cli/server with a fresh Next.js standalone build. Runs automatically
// before `npm pack` and `npm publish` (prepack), so a stale build never ships.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const out = path.join(here, "server");
const standalone = path.join(root, ".next", "standalone");

execSync("npm run build", {
  cwd: root,
  // stderr, because `npm pack --json` and friends read stdout.
  stdio: ["ignore", 2, 2],
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
});

fs.rmSync(out, { recursive: true, force: true });
// Only what the server needs, whatever else the tracer picked up.
for (const entry of ["server.js", "package.json", "node_modules", ".next"]) {
  fs.cpSync(path.join(standalone, entry), path.join(out, entry), { recursive: true });
}
fs.cpSync(path.join(root, ".next", "static"), path.join(out, ".next", "static"), { recursive: true });
fs.cpSync(path.join(root, "public"), path.join(out, "public"), { recursive: true });
fs.copyFileSync(path.join(root, "LICENSE"), path.join(here, "LICENSE"));

// .next/node_modules holds symlinks with hashed names (better-sqlite3-90e2…), and
// npm drops symlinks. Replace each with a tiny package that re-exports the target.
const aliases = path.join(standalone, ".next", "node_modules");
for (const name of fs.existsSync(aliases) ? fs.readdirSync(aliases) : []) {
  const target = path.relative(
    fs.realpathSync(path.join(standalone, "node_modules")),
    fs.realpathSync(path.join(aliases, name)),
  );
  const stub = path.join(out, ".next", "node_modules", name);
  fs.rmSync(stub, { recursive: true, force: true });
  fs.mkdirSync(stub, { recursive: true });
  const request = `../../../node_modules/${target.split(path.sep).join("/")}`;
  fs.writeFileSync(path.join(stub, "index.js"), `module.exports = require(${JSON.stringify(request)});\n`);
}

// The tracer copies only this machine's SQLite binary. Ship all prebuilt ones.
const sqlite = path.join(out, "node_modules", "better-sqlite3");
fs.rmSync(path.join(sqlite, "build"), { recursive: true, force: true });
fs.cpSync(
  path.join(root, "node_modules", "better-sqlite3", "prebuilds"),
  path.join(sqlite, "prebuilds"),
  { recursive: true },
);

// sharp is platform-specific and only used by next/image, which Specly does not use.
for (const name of ["sharp", "@img", "@emnapi"]) {
  fs.rmSync(path.join(out, "node_modules", name), { recursive: true, force: true });
}

// Next.js writes this machine's absolute paths into the output. Strip them, and
// refuse to continue when anything private is left.
const rootPath = fs.realpathSync(root);
const variants = [rootPath, JSON.stringify(rootPath).slice(1, -1)];
for (const file of fs.readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (file.isSymbolicLink()) throw new Error(`npm membuang symlink: ${path.join(file.parentPath, file.name)}`);
  if (!file.isFile()) continue;
  const full = path.join(file.parentPath, file.name);
  if (/\.sqlite|^secret\.key$|^\.env/.test(file.name)) {
    throw new Error(`File pribadi ikut terbawa: ${full}`);
  }
  if (!/\.(js|cjs|mjs|json|map|html|rsc|meta|txt)$/.test(file.name)) continue;
  const text = fs.readFileSync(full, "utf8");
  const clean = variants.reduce((t, v) => t.replaceAll(v, "/specly"), text);
  if (clean !== text) fs.writeFileSync(full, clean);
}

console.error("Paket siap di cli/server");
