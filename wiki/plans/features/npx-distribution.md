# Run Specly with npx

Status: released on GitHub (2026-12-23) · Owner: Developer

## Intent

User decision (2026-12-23): people run Specly through `npx` instead of a desktop installer, and the
usage guide must be clear and easy to follow. Readers may be non-technical, so it assumes no Node.js.

## Decisions

- **Served from GitHub Releases**, because the user could not sign up on npmjs (approved 2026-12-23).
  Release steps and constraints: [`docs/deployment.md`](../../../docs/deployment.md).
- **Versioned address plus an update notice** in the launcher: npx caches by address, so a fixed "latest"
  address never updates (tested with npm 10).
- **Tags without `v`**, so a release does not start the desktop installer workflow.
- **Self-contained package** in `cli/`: the standalone build plus every better-sqlite3 prebuilt binary,
  no npm dependencies (13 MB download). `prepack` always rebuilds.
- **Data folder shared with the desktop app**, so existing projects show up.
- **Port 3737**, next free one if busy; a second launch opens the running instance. Loopback only.
- **Request guard** (`proxy.ts`, `lib/request-guard.ts`): refuses requests caused by other sites, and
  foreign host names on personal installs (DNS rebinding). Covers desktop and Docker too.

## Open

- A shorter command (`npx specly-app@latest`) if an npm account becomes possible. `specly` itself is taken.
- Future of `desktop/` and its release workflow: undecided, left in place.
- Windows and Linux have not been run; only macOS (Intel).

## Verification

- `npx tsc --noEmit`, `npx eslint <changed files>`, `npm test`.
- `npm pack` in `cli/`, run the tarball through `npx` with an empty `HOME`: the page opens, a project can
  be created, cross-site and foreign-host requests get 403, Ctrl+C stops the server.
