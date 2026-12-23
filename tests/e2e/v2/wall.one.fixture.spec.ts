import { expect, test } from "@playwright/test";
import { serveFixtureMedia } from "./fixture-media";

/* ONE approved product (tests/fixtures/products/one.ts). */
test.beforeEach(async ({ context }) => {
  await serveFixtureMedia(context);
});

test("one product is featured on its own: no wall tile repeating it, no filters or counts", async ({ page }) => {
  await page.goto("/");
  const room = page.getByTestId("control-room");
  await expect(page.locator("#work-title")).toHaveText("Selected work");
  await expect(room.locator("ul > li[data-slug]")).toHaveCount(0);
  await expect(room.getByRole("list", { name: "Products on the wall" })).toHaveCount(0);
  const program = page.getByTestId("program");
  await expect(program).toHaveAttribute("data-slug", "fixture-ledger");
  await expect(program).toHaveAttribute("data-featured", "true");
  await expect(program).not.toContainText("On program");
  await expect(program.getByRole("heading", { name: "Fixture · Ledger console" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Category" })).toHaveCount(0);
  await expect(page.getByLabel("Find a technology")).toHaveCount(0);
  await expect(page.getByTestId("wall-count")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /previews/ })).toHaveCount(0);
  await expect(page.getByTestId("proof-line")).toHaveText(/1 product · 1 category/);
  // Directly under the section rule: no empty wall row above the product.
  const rule = await page.locator("#work header").boundingBox();
  const box = await program.boundingBox();
  expect(box!.y - (rule!.y + rule!.height)).toBeLessThanOrEqual(32);
});

test("the explicit details link and user-controlled playback remain", async ({ page }) => {
  await page.goto("/");
  const program = page.getByTestId("program");
  await expect(program.getByRole("link", { name: /View project/ })).toHaveAttribute("href", "/work/fixture-ledger");
  await expect(page.getByTestId("program-video")).toHaveCount(0); // nothing plays until asked
  await program.getByRole("button", { name: /Watch recording/ }).click();
  const video = page.getByTestId("program-video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 10_000 }).toBeGreaterThan(0.3);
  await video.evaluate((v: HTMLVideoElement) => v.pause());
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("one guide row that opens the product page", async ({ page }) => {
    await page.goto("/");
    const guide = page.getByTestId("control-room").getByRole("list", { name: "Products", exact: true });
    await expect(guide.locator("li")).toHaveCount(1);
    await expect(page.getByTestId("program")).toBeHidden();
    await guide.getByRole("link", { name: /Fixture · Ledger console/ }).click();
    await expect(page).toHaveURL(/\/work\/fixture-ledger$/);
  });
});

test("the rundown has one row and the product page has no previous/next", async ({ page }) => {
  await page.goto("/work");
  await expect(page.getByTestId("rundown-table").locator("tbody tr")).toHaveCount(1);
  await page.goto("/work/fixture-ledger");
  await expect(page.getByRole("navigation", { name: "More products" })).toHaveCount(0);
});
