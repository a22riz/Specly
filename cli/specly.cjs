#!/usr/bin/env node
// Run with npx from a GitHub release: starts the bundled Next.js server on this computer and opens
// the browser. Keep the syntax old-Node friendly: the version check must run.
const { spawn } = require("child_process");
const net = require("net");
const os = require("os");
const path = require("path");

const MIN_NODE = 22;
const DEFAULT_PORT = 3737;
const PORT_TRIES = 20;

const VERSION = require("./package.json").version;
const REPO = "a22riz/Specly";
const command = (version) =>
  `npx https://github.com/${REPO}/releases/download/${version}/specly-app.tgz`;

const HELP = `Specly: susun PRD dari ide satu kalimat, siap untuk AI coding agent.

Cara pakai:
  ${command(VERSION)} [pilihan]

Pilihan:
  --port <nomor>   Pakai port tertentu (bawaan: ${DEFAULT_PORT})
  --no-open        Jangan buka browser otomatis
  --version        Tampilkan versi
  --help           Tampilkan bantuan ini
`;

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { port: null, open: true };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      console.log(HELP);
      process.exit(0);
    } else if (arg === "--version" || arg === "-v") {
      console.log(VERSION);
      process.exit(0);
    } else if (arg === "--no-open") {
      opts.open = false;
    } else if (arg === "--port" || arg.startsWith("--port=")) {
      const port = Number(arg === "--port" ? argv[++i] : arg.slice("--port=".length));
      if (!Number.isInteger(port) || port < 1024 || port > 65535) {
        fail("Port harus berupa angka 1024 sampai 65535, contoh: --port 4000");
      }
      opts.port = port;
    } else {
      fail(`Pilihan tidak dikenal: ${arg}\n\n${HELP}`);
    }
  }
  return opts;
}

/** Same folder as the desktop app, so projects made there show up here. */
function dataDir() {
  const home = os.homedir();
  if (process.platform === "darwin") return path.join(home, "Library", "Application Support", "Specly");
  if (process.platform === "win32") {
    return path.join(process.env.APPDATA || path.join(home, "AppData", "Roaming"), "Specly");
  }
  return path.join(process.env.XDG_CONFIG_HOME || path.join(home, ".config"), "Specly");
}

function answers(port, host) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host, timeout: 1000 });
    const done = (result) => () => {
      socket.destroy();
      resolve(result);
    };
    socket.once("connect", done(true));
    socket.once("error", done(false));
    socket.once("timeout", done(false));
  });
}

/**
 * Binding alone is not proof: macOS lets 127.0.0.1:3000 be taken while another
 * app listens on *:3000, and Specly would then hijack that app's address.
 */
async function isFree(port) {
  if ((await answers(port, "127.0.0.1")) || (await answers(port, "::1"))) return false;
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once("error", () => resolve(false));
    s.listen(port, "127.0.0.1", () => s.close(() => resolve(true)));
  });
}

async function isSpecly(url) {
  try {
    const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(2000) });
    const body = await res.json();
    return body.ok === true && body.app === "specly";
  } catch {
    return false;
  }
}

/** First free port, or the port where Specly already runs. */
async function findPort(wanted) {
  const first = wanted || DEFAULT_PORT;
  const last = wanted || DEFAULT_PORT + PORT_TRIES - 1;
  for (let port = first; port <= last; port++) {
    if (await isFree(port)) return { port, running: false };
    if (await isSpecly(`http://127.0.0.1:${port}`)) return { port, running: true };
  }
  return fail(
    wanted
      ? `Port ${wanted} sedang dipakai aplikasi lain. Coba nomor lain, misalnya --port ${wanted === 65535 ? 4000 : wanted + 1}`
      : `Port ${first} sampai ${last} sedang dipakai semua. Tambahkan --port 4000 di belakang perintahnya.`,
  );
}

/**
 * npx keeps running the version named in the address, so tell the user when a
 * newer release exists. Offline or rate-limited: stay silent.
 */
async function newerVersion() {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      signal: AbortSignal.timeout(5000),
    });
    const tag = String((await res.json()).tag_name);
    if (!/^\d+\.\d+\.\d+$/.test(tag)) return null;
    const [a, b] = [tag, VERSION].map((v) => v.split(".").map(Number));
    const i = a.findIndex((n, at) => n !== b[at]);
    return i >= 0 && a[i] > b[i] ? tag : null;
  } catch {
    return null;
  }
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["cmd", ["/c", "start", "", url]]
        : ["xdg-open", [url]];
  const child = spawn(cmd, args, { stdio: "ignore", detached: true });
  child.on("error", () => {}); // no browser opener: the address is printed anyway
  child.unref();
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { port, running } = await findPort(opts.port);
  const url = `http://127.0.0.1:${port}`;

  if (running) {
    console.log(`\nSpecly sudah berjalan di ${url}\n`);
    if (opts.open) openBrowser(url);
    return;
  }

  console.log("\nMenyalakan Specly...");
  const dbPath = path.resolve(process.env.PRD_DB_PATH || path.join(dataDir(), "prd.sqlite"));
  const server = spawn(process.execPath, [path.join(__dirname, "server", "server.js")], {
    // Next.js prints its own English banner on stdout; errors still show.
    stdio: ["ignore", "ignore", "inherit"],
    env: Object.assign({}, process.env, {
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      HOSTNAME: "127.0.0.1",
      PORT: String(port),
      PRD_DB_PATH: dbPath,
      SPECLY_PASSWORD: "", // personal computer: no password page
    }),
  });

  let stopping = false;
  const stop = () => {
    stopping = true;
    server.kill();
  };
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, stop);
  process.on("exit", () => server.kill());
  server.on("error", (err) => fail(`Specly gagal dinyalakan: ${err.message}`));
  server.on("exit", () => {
    if (!stopping) fail("Specly berhenti karena ada masalah. Pesan error ada di atas.");
    console.log("\nSpecly sudah berhenti. Semua proyekmu tetap tersimpan.\n");
    process.exit(0);
  });

  const deadline = Date.now() + 60000;
  while (!(await isSpecly(url))) {
    if (stopping) return;
    if (Date.now() > deadline) fail("Specly tidak merespons setelah 60 detik. Tutup lalu coba lagi.");
    await new Promise((r) => setTimeout(r, 250));
  }

  console.log(`
Specly siap dipakai:  ${url}
Data tersimpan di:    ${path.dirname(dbPath)}

Biarkan jendela ini tetap terbuka selama kamu memakai Specly.
Untuk berhenti, tekan Ctrl+C di sini.
`);
  if (opts.open) openBrowser(url);

  const newer = await newerVersion();
  if (newer && !stopping) {
    console.log(`Ada versi baru (${newer}). Lain kali, jalankan perintah ini:\n\n  ${command(newer)}\n`);
  }
}

if (Number(process.versions.node.split(".")[0]) < MIN_NODE) {
  fail(
    `Specly butuh Node.js versi ${MIN_NODE} atau lebih baru. Versi di komputermu: ${process.versions.node}.\n` +
      "Download versi LTS di https://nodejs.org, pasang, buka terminal baru, lalu coba lagi.",
  );
}
main().catch((err) => fail(`Specly gagal dinyalakan: ${err.message}`));
