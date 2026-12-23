import assert from "node:assert/strict";
import fs from "node:fs";

// The npx command contains the version, so every release has to update the docs.
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const { version } = JSON.parse(read("cli/package.json"));

for (const file of ["README.md", "docs/panduan-npx.md", "cli/README.md"]) {
  const found = [...read(file).matchAll(/releases\/download\/([^/]+)\/specly-app\.tgz/g)].map((m) => m[1]);
  assert.ok(found.length > 0, `${file}: perintah npx tidak ada`);
  assert.deepEqual([...new Set(found)], [version], `${file}: versi harus ${version}`);
}

console.log("npx-docs: ok");
