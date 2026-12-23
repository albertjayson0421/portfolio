import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests run against production builds in installed Google Chrome
 * (channel "chrome": real GPU WebGL and H.264 playback).
 *
 *   npm run build && npm run build:fixtures
 *   npm run test:e2e        (starts `next start` for production on :3100 and
 *                            for the fixture builds on :3201–3204)
 *   BASE_URL=http://localhost:3000 npm run test:e2e   (reuse a running server)
 *   FIXTURES=0 npm run test:e2e                       (production tests only)
 *
 * Fixture builds (PORTFOLIO_FIXTURE=…) hold test-only sample products for the
 * v2 wall; their specs end in "<name>.fixture.spec.ts".
 */
const PORT = Number(process.env.PORT ?? 3100);
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const FIXTURES = [
  ["ten", 3201],
  ["few", 3202],
  ["one", 3203],
  ["two", 3204],
] as const;
const RUN_FIXTURES = process.env.FIXTURES !== "0";
const env = (extra: Record<string, string>) =>
  Object.fromEntries(Object.entries({ ...process.env, NEXT_TELEMETRY_DISABLED: "1", ...extra }).filter(([, v]) => typeof v === "string")) as Record<string, string>;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 4,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  outputDir: "test-results",
  use: {
    baseURL: BASE_URL,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: { args: ["--disable-smooth-scrolling", "--force-color-profile=srgb"] },
  },
  webServer: [
    ...(process.env.BASE_URL
      ? []
      : [{ command: `npx next start -p ${PORT}`, url: BASE_URL, reuseExistingServer: true, timeout: 120_000, env: env({}) }]),
    ...(RUN_FIXTURES
      ? FIXTURES.map(([name, port]) => ({
          command: `npx next start -p ${port}`,
          url: `http://localhost:${port}`,
          reuseExistingServer: true,
          timeout: 120_000,
          env: env({ PORTFOLIO_FIXTURE: name }),
        }))
      : []),
  ],
  projects: [
    { name: "desktop", testIgnore: /\.fixture\.spec\.ts$/, use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "mobile",
      testIgnore: /\.fixture\.spec\.ts$/,
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
    ...(RUN_FIXTURES
      ? FIXTURES.map(([name, port]) => ({
          name: `fixture-${name}`,
          testMatch: new RegExp(`${name}\\.fixture\\.spec\\.ts$`),
          use: { baseURL: `http://localhost:${port}`, viewport: { width: 1440, height: 900 } },
        }))
      : []),
  ],
});
