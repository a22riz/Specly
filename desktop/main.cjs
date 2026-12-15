// Specly desktop shell: starts the bundled Next.js standalone server on a free
// localhost port and shows it in a window. The server runs in an Electron
// utility process (Electron's own Node, no Dock icon on macOS), so users need
// nothing else installed.
const { app, BrowserWindow, dialog, shell, utilityProcess } = require("electron");
const net = require("node:net");
const path = require("node:path");

let server = null;
let serverExited = false;
let win = null;

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.unref();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (serverExited) throw new Error("Server Specly berhenti saat dinyalakan.");
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Server Specly tidak merespons.");
}

async function startServer() {
  const serverDir = app.isPackaged
    ? path.join(process.resourcesPath, "server")
    : path.join(__dirname, "server");
  const dataDir = app.getPath("userData");
  const port = await freePort();
  // A child_process.spawn of the app binary would show a second "exec" icon in
  // the macOS Dock; a utility process stays hidden.
  server = utilityProcess.fork(path.join(serverDir, "server.js"), [], {
    cwd: serverDir,
    serviceName: "Specly Server",
    env: {
      ...process.env,
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      HOSTNAME: "127.0.0.1",
      PORT: String(port),
      // Database and the auto-generated secret.key live in the OS app-data
      // folder, so they survive app updates and reinstalls.
      PRD_DB_PATH: path.join(dataDir, "prd.sqlite"),
      // Personal machine: never a password gate here.
      SPECLY_PASSWORD: "",
    },
    stdio: "inherit",
  });
  server.on("exit", () => {
    serverExited = true;
  });
  const url = `http://127.0.0.1:${port}`;
  await waitForServer(url);
  return url;
}

function createWindow(url) {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: "Specly",
    backgroundColor: "#ffffff",
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.removeMenu?.();
  // Links that leave the app (docs, provider sites) open in the default browser.
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (!target.startsWith(url)) shell.openExternal(target);
    return { action: target.startsWith(url) ? "allow" : "deny" };
  });
  win.webContents.on("will-navigate", (event, target) => {
    if (!target.startsWith(url)) {
      event.preventDefault();
      shell.openExternal(target);
    }
  });
  win.loadURL(url);
}

function stopServer() {
  if (server && !serverExited) server.kill();
  server = null;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const url = await startServer();
      createWindow(url);
      app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow(url);
      });
    } catch (err) {
      dialog.showErrorBox("Specly gagal dibuka", String(err?.message ?? err));
      app.quit();
    }
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
  app.on("before-quit", stopServer);
  app.on("will-quit", stopServer);
}
