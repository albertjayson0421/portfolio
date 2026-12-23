import { expect, test } from "@playwright/test";

/* A browser with WebGL switched off entirely. launchOptions must be file-level. */
test.use({ launchOptions: { args: ["--disable-webgl", "--disable-webgl2", "--disable-3d-apis", "--disable-smooth-scrolling"] } });

test("WebGL disabled: falls back to the still and keeps the demo usable", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop only");
  await page.goto("/lab");
  await expect(page.locator("html")).toHaveAttribute("data-scene-reason", "webgl", { timeout: 15_000 });
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("[data-scene-img]")).toBeVisible();
  await page.locator('#demo [data-action="run"]').click();
  await expect(page.locator("#demo").getByTestId("invoice-status")).toContainText("Ready to approve");
});
