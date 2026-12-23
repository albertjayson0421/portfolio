#!/usr/bin/env node
/**
 * TEST ONLY. Builds the fixture variants of the site (tests/fixtures/products)
 * into .next-fixture-<name>, and generates their synthetic media. The normal
 * `next build` (.next) never includes any of it.
 *
 *   node scripts/build-fixtures.mjs [ten few one two]
 */
import { spawnSync } from "node:child_process";

const names = process.argv.slice(2).length ? process.argv.slice(2) : ["ten", "few", "one", "two"];
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

const media = spawnSync(process.execPath, ["scripts/make-fixture-media.mjs"], { stdio: "inherit" });
if (media.status !== 0) process.exit(media.status ?? 1);

for (const name of names) {
  console.log(`\n▶ fixture build: ${name}`);
  const r = spawnSync(npx, ["next", "build"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, PORTFOLIO_FIXTURE: name, NEXT_TELEMETRY_DISABLED: "1" },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
