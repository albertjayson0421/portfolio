import { expect, test } from "@playwright/test";
import { serveFixtureMedia } from "./fixture-media";

/* FEWER THAN TEN (tests/fixtures/products/few.ts): three categories, one listed stack. */
test.beforeEach(async ({ context }) => {
  await serveFixtureMedia(context);
});

test("renders only the approved entries — never empty slots", async ({ page }) => {
  await page.goto("/");
  const room = page.getByTestId("control-room");
  await expect(room.locator("ul > li[data-slug]")).toHaveCount(4);
  await expect(page.getByTestId("proof-line")).toHaveText(/4 products · 3 categories/);
  await expect(page.getByTestId("wall-count")).toHaveText("4 products");
});

test("categories show (three populated); the stack finder does not (one listed stack)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("group", { name: "Category" }).getByRole("button")).toHaveText(["All", "Business systems", "Websites", "AI & automation"]);
  await expect(page.getByLabel("Find a technology")).toHaveCount(0);
  await expect(page.getByTestId("tech-summary")).toHaveCount(0);
});

/** Each tile's box, in order. */
const tiles = (page: import("@playwright/test").Page) =>
  page.getByTestId("control-room").locator("ul > li[data-slug]").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));

test("four tiles use the row's width — no empty fifth column", async ({ page }) => {
  await page.goto("/");
  const boxes = await tiles(page);
  const wall = await page.getByTestId("control-room").getByRole("list", { name: "Products on the wall" }).boundingBox();
  expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBe(1); // one row
  expect(boxes.at(-1)!.right).toBeGreaterThan(wall!.x + wall!.width - 2); // reaches the right edge
  for (const b of boxes) expect(b.width).toBeLessThanOrEqual(440.5);
});

test.describe("at 768", () => {
  test.use({ viewport: { width: 768, height: 1024 } });
  test("four tiles form two even rows of two", async ({ page }) => {
    await page.goto("/");
    const boxes = await tiles(page);
    expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBe(2);
    expect(new Set(boxes.map((b) => Math.round(b.left))).size).toBe(2);
  });
});

test("a technology in the URL that cannot apply is ignored", async ({ page }) => {
  await page.goto("/?tech=react");
  await expect(page.getByTestId("control-room").locator("ul > li[data-slug]")).toHaveCount(4);
});
