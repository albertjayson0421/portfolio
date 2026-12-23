import fs from "node:fs";
import path from "node:path";
import type { BrowserContext, Page } from "@playwright/test";

/** Serves tests/fixtures/media (scripts/make-fixture-media.mjs) for /fixtures/media/* requests. */
const DIR = path.resolve("tests/fixtures/media");

export async function serveFixtureMedia(target: BrowserContext | Page) {
  await target.route("**/fixtures/media/**", (route) => {
    const file = path.join(DIR, decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/fixtures\/media\//, "")));
    if (!file.startsWith(DIR) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ path: file });
  });
}

/** Wall videos that are actually decoding right now. */
export const playingWallVideos = (page: Page) =>
  page.locator("[data-testid='control-room'] li[data-slug] video").evaluateAll(
    (vs) => (vs as HTMLVideoElement[]).filter((v) => v.getAttribute("src") && !v.paused && !v.ended).length,
  );
