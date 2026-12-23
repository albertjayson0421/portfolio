import { expect, test } from "@playwright/test";
import { playingWallVideos, serveFixtureMedia } from "./fixture-media";

/* TWO approved products (tests/fixtures/products/two.ts): two categories, both with a stack. */
test.beforeEach(async ({ context }) => {
  await serveFixtureMedia(context);
});

const room = (page: import("@playwright/test").Page) => page.getByTestId("control-room");
const tiles = (page: import("@playwright/test").Page) =>
  room(page).locator("ul > li[data-slug]").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));

test("two tiles side by side at a sensible size; no placeholder slots or inflated counts", async ({ page }) => {
  await page.goto("/");
  await expect(room(page).locator("ul > li[data-slug]")).toHaveCount(2);
  const boxes = await tiles(page);
  expect(Math.round(boxes[0].top)).toBe(Math.round(boxes[1].top));
  for (const b of boxes) {
    expect(b.width).toBeLessThanOrEqual(440.5);
    expect(b.width).toBeGreaterThan(400); // wider than a five-column tile (≈250px at 1440)
  }
  await expect(page.getByTestId("proof-line")).toHaveText(/2 products · 2 categories/);
  await expect(page.getByTestId("wall-count")).toHaveText("2 products");
  await expect(page.getByRole("group", { name: "Category" }).getByRole("button")).toHaveText(["All", "Business systems", "AI & automation"]);
  await expect(page.getByLabel("Find a technology")).toBeVisible();
});

test("selection, keyboard and pause stay understandable", async ({ page }) => {
  await page.goto("/");
  const intake = room(page).getByRole("button", { name: "Select Fixture · Document intake" });
  await intake.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("program")).toHaveAttribute("data-slug", "fixture-intake");
  await expect(room(page).locator('li[data-slug="fixture-intake"]')).toContainText("On program");
  await expect(page.getByTestId("wall-status")).toHaveText("Selected Fixture · Document intake");
  await expect.poll(() => playingWallVideos(page), { timeout: 10_000 }).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Pause previews" }).click();
  await expect.poll(() => playingWallVideos(page)).toBe(0);
});

test("filtering to one product keeps the tile size (no reflow into a bigger tile)", async ({ page }) => {
  await page.goto("/");
  const before = (await tiles(page))[0].width;
  await page.getByRole("group", { name: "Category" }).getByRole("button", { name: "AI & automation" }).click();
  await expect(page.getByTestId("wall-count")).toHaveText("1 matching product · 1 hidden");
  const after = await tiles(page);
  expect(after).toHaveLength(1);
  expect(Math.abs(after[0].width - before)).toBeLessThan(1);
});

test.describe("at 768", () => {
  test.use({ viewport: { width: 768, height: 1024 } });
  test("two even columns", async ({ page }) => {
    await page.goto("/");
    const boxes = await tiles(page);
    expect(Math.round(boxes[0].top)).toBe(Math.round(boxes[1].top));
    expect(Math.abs(boxes[0].width - boxes[1].width)).toBeLessThan(1);
  });
});
