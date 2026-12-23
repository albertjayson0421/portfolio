import { expect, test } from "@playwright/test";
import media from "../../src/content/media.json" with { type: "json" };

type Entry = { durationSec: number; chapters: { start: number; title: string }[]; full: { mp4: string } };
const entries = media as Record<string, Entry>;

test.describe("project video", () => {
  for (const slug of ["document-processing", "enterprise-search", "inventory-operations"]) {
    test(`${slug}: the reconstruction actually plays, seeks by chapter and is labelled`, async ({ page }) => {
      const entry = entries[slug];
      expect(entry, "manifest entry").toBeTruthy();
      await page.goto(`/work/${slug}`);
      const player = page.getByTestId("video-player");
      await expect(player).toContainText("Reconstruction · Sample data");
      const video = player.locator("video");
      await expect(video).toHaveAttribute("preload", "none");
      await expect(video).not.toHaveAttribute("autoplay", /.*/);
      await expect(video).toHaveAttribute("poster", `/media/${slug}/poster.jpg`);
      await expect(video.locator(`source[src="${entry.full.mp4}"]`)).toHaveCount(1);
      await expect(video.locator('track[kind="chapters"]')).toHaveCount(1);
      await expect(video.locator('track[kind="descriptions"]')).toHaveCount(1);

      // Real playback: time advances and duration matches the manifest.
      await video.evaluate((v: HTMLVideoElement) => {
        v.muted = true;
        return v.play();
      });
      await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.8);
      const duration = await video.evaluate((v: HTMLVideoElement) => v.duration);
      expect(Math.abs(duration - entry.durationSec)).toBeLessThan(0.6);
      expect(await video.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBe(1920);

      // Chapter buttons seek.
      const third = entry.chapters[2];
      await player.getByRole("button", { name: new RegExp(third.title) }).click();
      await expect
        .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
        .toBeGreaterThanOrEqual(third.start - 0.05);
      await expect(player.locator("details summary")).toHaveText("Descriptive transcript");
    });
  }

  test("projects without footage show no play control", async ({ page }) => {
    for (const slug of ["workflow-agents", "saas-platform"]) {
      await page.goto(`/work/${slug}`);
      await expect(page.locator("video")).toHaveCount(0);
      await expect(page.locator('[data-media-action="watch"]')).toHaveCount(0);
      await expect(page.locator("#walkthrough")).toBeVisible();
    }
  });

  test("a failing recording shows a fallback with a working link to the demo", async ({ page }) => {
    await page.route("**/*.mp4", (route) => route.abort());
    await page.goto("/work/inventory-operations");
    await page
      .getByTestId("video-player")
      .locator("video")
      .evaluate((v: HTMLVideoElement) => v.play().catch(() => undefined));
    const fallback = page.getByTestId("video-fallback");
    await expect(fallback).toBeVisible();
    await expect(fallback).toContainText("could not be loaded");
    await fallback.getByRole("link", { name: /Try the duplicate-receipt demo/ }).click();
    await expect(page).toHaveURL(/#try$/);
    await expect(page.locator('[data-demo="inventory"]')).toBeInViewport();
  });
});
