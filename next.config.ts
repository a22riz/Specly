import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  // lib/db.ts resolves data/ from process.cwd(), so the tracer copies the local
  // database and secret.key into .next/standalone. Never ship them (Docker image,
  // desktop installer).
  outputFileTracingExcludes: { "/*": ["./data/**/*", "./.env*"] },
  cacheComponents: true,
  partialPrefetching: true,
  // shortcut: `turbopackFileSystemCacheForDev: false` disables Turbopack's
  // persistent dev cache to dodge the Next 16.4.x HMR reload loop
  // (vercel/next.js#100251: first `restart` emission reloads an open tab forever
  // after `next dev` restarts). Upgrade: drop that key once the loop is fixed
  // upstream (16.5.0-canary.13 still loops).
  experimental: { agentUpgrade: "security", turbopackFileSystemCacheForDev: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
