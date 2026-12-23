import { expect, test } from "@playwright/test";
import { playingWallVideos, serveFixtureMedia } from "./fixture-media";

/*
 * TEN approved fixture products (tests/fixtures/products/ten.ts), built with
 * PORTFOLIO_FIXTURE=ten. Covers handoff/DESIGN.md v2 "Implementation acceptance".
 */
const ORDER = [
  "fixture-ledger",
  "fixture-intake",
  "fixture-clinic",
  "fixture-storefront",
  "fixture-analytics",
  "fixture-assistant",
  "fixture-field",
  "fixture-marketing",
  "fixture-inventory",
  "fixture-learning",
];

test.beforeEach(async ({ context }) => {
  await serveFixtureMedia(context);
});

const room = (page: import("@playwright/test").Page) => page.getByTestId("control-room");
const monitors = (page: import("@playwright/test").Page) => room(page).locator("ul > li[data-slug]");

test.describe("the wall", () => {
  test("renders exactly the approved products, in curated order, with an accurate proof line", async ({ page }) => {
    await page.goto("/");
    await expect(monitors(page)).toHaveCount(10);
    expect(await monitors(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")))).toEqual(ORDER);
    await expect(page.getByTestId("proof-line")).toHaveText(/^\s*·\s*10 products · 5 categories$/);
    await expect(page.locator("main")).not.toContainText("Should never appear");
    await expect(page.getByTestId("wall-count")).toHaveText("10 products");
    // The first product is on program, poster only — nothing plays until asked.
    await expect(page.getByTestId("program")).toHaveAttribute("data-slug", "fixture-ledger");
    await expect(page.getByTestId("program-video")).toHaveCount(0);
    await expect(monitors(page).first()).toContainText("On program");
    await expect(monitors(page).first().getByRole("button", { name: "Select Fixture · Ledger console" })).toHaveAttribute("aria-pressed", "true");
  });

  test("channels filter in place, persist in the URL and announce the count", async ({ page }) => {
    await page.goto("/");
    const chips = page.getByRole("group", { name: "Category" });
    await expect(chips.getByRole("button")).toHaveText(["All", "Business systems", "AI & automation", "Websites", "Commerce", "SaaS platforms"]);
    await chips.getByRole("button", { name: "Business systems" }).click();
    await expect(page).toHaveURL(/\?category=business-systems$/);
    await expect(monitors(page)).toHaveCount(3);
    await expect(page.getByTestId("wall-count")).toHaveText("3 matching products · 7 hidden");
    await expect(page.getByTestId("wall-status")).toHaveText("3 matching products");
    // The selection (ledger) still matches, so it stays on program.
    await expect(page.getByTestId("program")).toHaveAttribute("data-slug", "fixture-ledger");
    await chips.getByRole("button", { name: "Websites" }).click();
    // Ledger no longer matches: the first match is selected, without scrolling.
    await expect(page.getByTestId("program")).toHaveAttribute("data-slug", "fixture-clinic");
    await chips.getByRole("button", { name: "All" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(monitors(page)).toHaveCount(10);
    await expect(page.getByTestId("wall-count")).toHaveText("10 products");
    await expect(page.getByTestId("wall-status")).toHaveText("10 products");
  });

  test("the stack finder intersects with the channel; no matches offers a reset", async ({ page }) => {
    await page.goto("/");
    const finder = page.getByLabel("Find a technology");
    const selected = () => finder.evaluate((s: HTMLSelectElement) => s.selectedOptions[0].textContent);
    await finder.selectOption("react");
    await expect(page.getByTestId("tech-summary")).toHaveText("Across all products with a listed stack: React in 6 of 9 · 2019–2025");
    await expect(monitors(page)).toHaveCount(6);
    await expect(page.getByTestId("wall-count")).toHaveText("6 matching products · 4 hidden");
    expect(await selected()).toBe("React (6)");
    await expect(room(page).locator('li[data-slug="fixture-learning"]')).toHaveCount(0); // unknown stack never matches
    await page.getByRole("group", { name: "Category" }).getByRole("button", { name: "Business systems" }).click();
    await expect(page).toHaveURL(/category=business-systems/);
    await expect(page).toHaveURL(/tech=react/);
    expect(await monitors(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")))).toEqual(["fixture-ledger", "fixture-field"]);
    // Filtered numbers follow the category; the portfolio-wide line says it is portfolio-wide.
    await expect(page.getByTestId("wall-count")).toHaveText("2 matching products · 8 hidden");
    await expect(page.getByTestId("wall-status")).toHaveText("2 matching products");
    expect(await selected()).toBe("React (2)");
    await expect(page.getByTestId("tech-summary")).toHaveText("Across all products with a listed stack: React in 6 of 9 · 2019–2025");
    await page.getByRole("group", { name: "Category" }).getByRole("button", { name: "Commerce" }).click();
    await finder.selectOption("python");
    await expect(page.getByTestId("no-matches")).toContainText("No matching products");
    await expect(page.getByTestId("wall-count")).toHaveText("0 matching products · 10 hidden");
    await expect(page.getByTestId("wall-status")).toHaveText("No matching products");
    expect(await selected()).toBe("Python (0)");
    await expect(page.getByTestId("tech-summary")).toHaveText("Across all products with a listed stack: Python in 4 of 9 · 2021–2025");
    await expect(page.getByTestId("program")).toHaveCount(0);
    await page.getByRole("button", { name: "Show all products" }).click();
    await expect(monitors(page)).toHaveCount(10);
    await expect(page.getByTestId("program")).toHaveCount(1);
    await expect(page.getByTestId("wall-count")).toHaveText("10 products");
    await expect(page.getByTestId("tech-summary")).toHaveCount(0);
  });

  test("filtered counts and the portfolio-wide line survive a product page and Back", async ({ page }) => {
    await page.goto("/?category=business-systems&tech=react");
    await expect(page.getByTestId("wall-count")).toHaveText("2 matching products · 8 hidden");
    await monitors(page).first().getByRole("link", { name: /Fixture · Ledger console/ }).click();
    await expect(page).toHaveURL(/\/work\/fixture-ledger$/);
    await page.goBack();
    await expect(page).toHaveURL(/\?category=business-systems&tech=react$/);
    await expect(page.getByTestId("wall-count")).toHaveText("2 matching products · 8 hidden");
    await expect(page.getByTestId("tech-summary")).toHaveText("Across all products with a listed stack: React in 6 of 9 · 2019–2025");
    expect(await page.getByLabel("Find a technology").evaluate((s: HTMLSelectElement) => s.selectedOptions[0].textContent)).toBe("React (2)");
  });

  test("filters survive a visit to a product page and Back", async ({ page }) => {
    await page.goto("/?category=websites");
    await expect(monitors(page)).toHaveCount(2);
    await monitors(page).first().getByRole("link", { name: /Fixture · Clinic booking site/ }).click();
    await expect(page).toHaveURL(/\/work\/fixture-clinic$/);
    await page.goBack();
    await expect(page).toHaveURL(/\?category=websites$/);
    await expect(monitors(page)).toHaveCount(2);
    await expect(page.getByRole("group", { name: "Category" }).getByRole("button", { name: "Websites" })).toHaveAttribute("aria-pressed", "true");
  });

  test("keyboard selection updates the program and is announced; selection ≠ focus", async ({ page }) => {
    await page.goto("/");
    const intake = room(page).getByRole("button", { name: "Select Fixture · Document intake" });
    await intake.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("program")).toHaveAttribute("data-slug", "fixture-intake");
    await expect(page.locator("#program-title")).toHaveText("Fixture · Document intake");
    await expect(page.getByTestId("wall-status")).toHaveText("Selected Fixture · Document intake");
    await expect(intake).toHaveAttribute("aria-pressed", "true");
    await expect(intake).toBeFocused();
    const clinic = room(page).getByRole("button", { name: "Select Fixture · Clinic booking site" });
    await clinic.focus();
    await page.keyboard.press("Space");
    await expect(page.getByTestId("program")).toHaveAttribute("data-slug", "fixture-clinic");
    await expect(room(page).locator('li[data-slug="fixture-clinic"]')).toContainText("On program");
    await expect(room(page).locator('li[data-slug="fixture-intake"]')).not.toContainText("On program");
  });

  test("program actions follow the record: recording, live link, permission label", async ({ page }) => {
    await page.goto("/");
    const program = page.getByTestId("program");
    await expect(program).toContainText("ledger.example.com");
    await expect(program).toContainText("Client work, shown with permission");
    await expect(program.getByRole("link", { name: /Visit live site/ })).toHaveAttribute("href", "https://ledger.example.com/");
    await expect(program.getByRole("link", { name: /View project/ })).toHaveAttribute("href", "/work/fixture-ledger");
    await expect(program).toContainText("Recorded from the live site on 20 Dec 2026");
    // Field: URL supplied but not reachability-checked → no live link.
    await room(page).getByRole("button", { name: "Select Fixture · Field service app" }).click();
    await expect(program.getByRole("link", { name: /Visit live site/ })).toHaveCount(0);
    await expect(program).toContainText("field.example.com");
  });

  test("anonymous and missing media: text-only panel, designed slates, no false actions", async ({ page }) => {
    await page.goto("/");
    const assistant = room(page).locator('li[data-slug="fixture-assistant"]');
    await expect(assistant).toContainText("Text only · client not named");
    await expect(assistant.locator("video, img")).toHaveCount(0);
    await assistant.getByRole("button").click();
    const program = page.getByTestId("program");
    await expect(program).not.toContainText("example.com");
    await expect(program.getByRole("button", { name: /Watch recording/ })).toHaveCount(0);
    await expect(program.getByRole("link", { name: /Visit live site/ })).toHaveCount(0);
    await expect(program).not.toContainText("Recorded from the live site");
    // No media at all.
    await expect(room(page).locator('li[data-slug="fixture-marketing"]')).toContainText("Preview unavailable");
    // A poster that fails to load.
    await expect(room(page).locator('li[data-slug="fixture-inventory"] [data-slate]')).toContainText("Preview unavailable");
    await room(page).getByRole("button", { name: "Select Fixture · Inventory sync" }).click();
    await expect(program.locator("[data-slate]")).toContainText("Preview unavailable");
    await expect(program.getByRole("button", { name: /Watch recording/ })).toHaveCount(0);
  });

  test("“Watch recording” plays only on request and pauses the wall's previews", async ({ page }) => {
    await page.goto("/");
    await expect.poll(() => playingWallVideos(page), { timeout: 10_000 }).toBeGreaterThan(0);
    await page.getByTestId("program").getByRole("button", { name: /Watch recording/ }).click();
    const video = page.getByTestId("program-video");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 10_000 }).toBeGreaterThan(0.3);
    await expect.poll(() => playingWallVideos(page)).toBe(0);
    // Selecting the same product again never restarts it.
    const t = await video.evaluate((v: HTMLVideoElement) => v.currentTime);
    await room(page).getByRole("button", { name: "Select Fixture · Ledger console" }).click();
    expect(await video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(t);
  });
});

test.describe("previews", () => {
  test("at most four decode at once on desktop; Pause previews stops them all", async ({ page }) => {
    await page.goto("/");
    await page.locator("#work").scrollIntoViewIfNeeded();
    await expect.poll(() => playingWallVideos(page), { timeout: 10_000 }).toBeGreaterThan(0);
    for (let i = 0; i < 6; i++) {
      expect(await playingWallVideos(page)).toBeLessThanOrEqual(4);
      await page.waitForTimeout(250);
    }
    const pause = page.getByRole("button", { name: "Pause previews" });
    await pause.click();
    await expect.poll(() => playingWallVideos(page)).toBe(0);
    await page.getByRole("button", { name: "Play previews" }).click();
    await expect.poll(() => playingWallVideos(page), { timeout: 10_000 }).toBeGreaterThan(0);
    // Off screen → paused and released.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => playingWallVideos(page)).toBe(0);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("posters only: nothing plays and there is no pause control", async ({ page }) => {
      await page.goto("/");
      await page.waitForTimeout(1500);
      expect(await playingWallVideos(page)).toBe(0);
      await expect(page.getByRole("button", { name: "Pause previews" })).toHaveCount(0);
      await expect(room(page).locator("li[data-slug] img").first()).toBeVisible();
    });
  });
});

test.describe("phones: the channel guide", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("a labelled list of rows linking to product pages; no wall video, no program", async ({ page }) => {
    await page.goto("/");
    const guide = room(page).getByRole("list", { name: "Products", exact: true });
    await expect(guide.locator("li")).toHaveCount(10);
    await expect(room(page).getByRole("list", { name: "Products on the wall" })).toBeHidden();
    await expect(page.getByTestId("program")).toBeHidden();
    await expect(page.getByRole("button", { name: "Pause previews" })).toBeHidden(); // nothing to pause in the guide
    await page.waitForTimeout(1200);
    expect(await playingWallVideos(page)).toBe(0);
    const row = guide.getByRole("link", { name: /Fixture · Document intake/ });
    await expect(row).toContainText("AI & automation · React, Python, FastAPI");
    const box = await row.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(72);
    await row.click();
    await expect(page).toHaveURL(/\/work\/fixture-intake$/);
  });

  test("the guide title and “View rundown” stack instead of squeezing side by side", async ({ page }) => {
    await page.goto("/");
    const title = await page.locator("#work-title").boundingBox();
    const rundown = page.locator("#work header").getByRole("link", { name: /View rundown/ });
    const link = await rundown.boundingBox();
    expect(link!.y).toBeGreaterThanOrEqual(title!.y + title!.height - 1);
    expect(link!.height).toBeGreaterThanOrEqual(44);
    expect(title!.height).toBeLessThan(34 * 1.04 * 2 + 4); // two lines at most at 390
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});

test.describe("product pages", () => {
  test("desktop: facts beside a 16:10 player that plays on request; previous and next", async ({ page }) => {
    await page.goto("/work/fixture-ledger");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fixture · Ledger console");
    await expect(page.getByTestId("product-page")).toContainText("Recorded from the live site on 20 Dec 2026");
    await page.getByTestId("product-player").getByRole("button", { name: /Watch recording/ }).click();
    const video = page.getByTestId("player-wide");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 10_000 }).toBeGreaterThan(0.3);
    await expect(page.getByRole("navigation", { name: "More products" }).getByRole("link")).toHaveCount(2);
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    test("portrait recording in a ≤70svh 9:19.5 viewport; desktop fallback when absent", async ({ page }) => {
      await page.goto("/work/fixture-ledger");
      await page.getByRole("button", { name: /Play phone recording/ }).click();
      const v = page.getByTestId("player-portrait");
      const box = await v.boundingBox();
      expect(box!.height).toBeLessThanOrEqual(844 * 0.7 + 1);
      expect(Math.abs(box!.width / box!.height - 390 / 844)).toBeLessThan(0.02);
      await expect.poll(() => v.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 10_000 }).toBeGreaterThan(0.3);
      // No phone recording → the desktop recording with visible text steps, never a false portrait offer.
      await page.goto("/work/fixture-intake");
      await expect(page.getByRole("button", { name: /Play phone recording/ })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /Watch recording/ })).toBeVisible();
      await expect(page.getByTestId("product-player")).toContainText("What the recording shows");
    });
  });
});

test.describe("rundown", () => {
  test("a table of only supplied fields; live links only when cleared; prints cleanly", async ({ page }) => {
    await page.goto("/work");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Everything, at a glance.");
    const table = page.getByTestId("rundown-table");
    await expect(table.locator("thead th")).toHaveText(["Product", "Category", "My role", "Stack", "Years", "Visit or details"]);
    await expect(table.locator("tbody tr")).toHaveCount(10);
    await expect(table.locator("a[data-visit]")).toHaveCount(7); // public and reachability-checked only (not field, assistant, marketing)
    await expect(table.locator('tr:has-text("Fixture · Marketing site") td').nth(3)).toHaveText("—");
    // On screen the addresses live in the link column only.
    await expect(table.locator("[data-print-url]").first()).toBeHidden();
    await page.emulateMedia({ media: "print" });
    await expect(table).toBeVisible();
    await expect(page.getByTestId("rundown-list")).toBeHidden();
    await expect(table.locator("thead")).toHaveCSS("display", "table-header-group");
    // On paper: the link column gives its width to the data; each cleared
    // address prints complete, on its own line under its product.
    await expect(table.locator("thead th:visible")).toHaveText(["Product", "Category", "My role", "Stack", "Years"]);
    const urls = table.locator("[data-print-url]");
    await expect(urls).toHaveCount(7);
    await expect(urls.first()).toBeVisible();
    await expect(urls.first()).toHaveText("Live site: https://ledger.example.com");
    await expect(urls.first()).toHaveCSS("display", "block");
    for (const el of await table.locator("tbody th, tbody td, thead th, [data-print-url]").all()) {
      if (!(await el.isVisible())) continue;
      const pt = parseFloat(await el.evaluate((e) => getComputedStyle(e).fontSize)) * 0.75;
      expect(pt).toBeGreaterThanOrEqual(10 - 0.01);
    }
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("every product is reachable: names on the wall link to their pages", async ({ page }) => {
    await page.goto("/");
    await monitors(page).nth(3).getByRole("link").click();
    await expect(page).toHaveURL(/\/work\/fixture-storefront$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fixture · Storefront with subscriptions");
  });
});
