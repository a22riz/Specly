// electron-builder drops node_modules folders from extraResources, and the
// Next.js standalone server needs its own node_modules. Copy the prepared
// server into the app's resources folder ourselves (runs before signing).
const fs = require("node:fs");
const path = require("node:path");

exports.default = async function afterPack(context) {
  const { appOutDir, electronPlatformName, packager } = context;
  const resources =
    electronPlatformName === "darwin"
      ? path.join(appOutDir, `${packager.appInfo.productFilename}.app`, "Contents", "Resources")
      : path.join(appOutDir, "resources");
  const target = path.join(resources, "server");
  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(path.join(__dirname, "server"), target, { recursive: true });
};
