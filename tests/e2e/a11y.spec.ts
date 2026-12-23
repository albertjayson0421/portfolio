import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";

const PAGES = ["/", "/work", "/lab", "/work/document-processing", "/work/workflow-agents", "/resume"];

for (const scheme of ["light", "dark"] as const) {
  test.describe(`axe audit (${scheme})`, () => {
    test.use({ colorScheme: scheme });
    for (const path of PAGES) {
      test(`${path} has no serious or critical violations`, async ({ page }) => {
        await page.goto(path);
        await page.waitForTimeout(400);
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .exclude("[data-scene-layer]")
          .analyze();
        const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(
          bad.map((v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`),
        ).toEqual([]);
      });
    }
  });
}

test("skip link appears on focus and moves to the main content", async ({ page }) => {
  await page.goto("/work/enterprise-search");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("theme: follows the system, an explicit choice persists, System resets it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/resume");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(23, 24, 21)");
  await page.emulateMedia({ colorScheme: "light" });
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(245, 242, 233)");
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(23, 24, 21)");
  await page.getByRole("radio", { name: "System" }).check();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
});

test("header theme switch exposes its state", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "header switch is visible on desktop");
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/work");
  const sw = page.getByRole("switch", { name: "Dark theme" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("mobile menu opens from the keyboard and closes with Escape", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "mobile only");
  await page.goto("/");
  const summary = page.locator("details summary").filter({ hasText: "Menu" });
  await summary.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("navigation", { name: "Menu" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("link", { name: /Experience/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

for (const width of [320, 360, 390, 768, 1440, 1920]) {
  test(`no horizontal overflow at ${width}px`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    for (const path of ["/", "/lab", "/work", "/work/document-processing", "/work/enterprise-search", "/work/inventory-operations", "/work/saas-platform", "/resume"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
    await context.close();
  });
}

/*
 * A phone at 200% page zoom lays out at half its width (390 → 195, 360 → 180
 * CSS px). Every page reflows, with every disclosure open and the Lab's demos
 * in their worked states; data tables scroll inside their own box instead of
 * the page. This is Chrome's narrow-viewport emulation, not a real phone's zoom.
 */
const ZOOM_200 = [
  [390, 195, 422],
  [360, 180, 390],
] as const;
const ALL_PAGES = [
  "/",
  "/work",
  "/lab",
  "/work/document-processing",
  "/work/enterprise-search",
  "/work/inventory-operations",
  "/work/workflow-agents",
  "/work/saas-platform",
  "/resume",
];
const zoomed = (browser: Browser, width: number, height: number) =>
  browser.newContext({ viewport: { width, height }, deviceScaleFactor: 4, isMobile: true, hasTouch: true });
const overflowOf = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const openDisclosures = (page: Page) => page.$$eval("details", (ds) => ds.forEach((d) => (d.open = true)));
/** Words in headings and outcome cards that the browser had to split across lines. */
const brokenWords = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    for (const el of document.querySelectorAll("h1, h2, h3, h4, [data-motif] :is(dt, dd, th, td, blockquote)")) {
      if (!el.getClientRects().length) continue;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const m of (node.textContent ?? "").matchAll(/\S+/g)) {
          if (/[-–/]/.test(m[0])) continue; // a hyphen or slash is a fair place to break
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          if ([...range.getClientRects()].filter((r) => r.width > 0).length > 1) out.push(`${el.tagName.toLowerCase()} “${m[0]}”`);
        }
      }
    }
    return out;
  });

for (const [device, width, height] of ZOOM_200) {
  test(`a ${device}px phone at 200% zoom: no page scrolls sideways or breaks a word, every header control on screen`, async ({ browser }, info) => {
    test.skip(info.project.name !== "desktop", "sets its own viewport; runs once");
    const context = await zoomed(browser, width, height);
    const page = await context.newPage();
    for (const path of ALL_PAGES) {
      await page.goto(path);
      expect(await overflowOf(page), `${path} at ${width} CSS px`).toBeLessThanOrEqual(0);
      await openDisclosures(page);
      expect(await overflowOf(page), `${path} at ${width} CSS px, every disclosure open`).toBeLessThanOrEqual(0);
      expect(await brokenWords(page), `${path} at ${width} CSS px`).toEqual([]);
    }
    await page.goto("/");
    const menu = page.locator("header summary");
    const box = await menu.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
    await expect(menu).toHaveAccessibleName(/Menu/);
    await expect(page.getByRole("link", { name: "Albert Arguelles, home" })).toBeVisible();
    // The theme switch lives in the menu below 360px, and works there.
    await expect(page.locator("header > div [role=switch]").first()).toBeHidden();
    await menu.click();
    const sw = page.getByRole("navigation", { name: "Menu" }).locator("xpath=..").getByRole("switch", { name: "Dark theme" });
    await expect(sw).toBeVisible();
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await sw.click();
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await context.close();
  });

  test(`a ${device}px phone at 200% zoom: the Lab's demos reflow in their worked states`, async ({ browser }, info) => {
    test.skip(info.project.name !== "desktop", "sets its own viewport; runs once");
    const context = await zoomed(browser, width, height);
    const page = await context.newPage();
    await page.goto("/lab");
    const invoice = page.locator('[data-demo="invoice"]');
    await invoice.getByRole("radio", { name: "₱4,950" }).check();
    await invoice.getByRole("radio", { name: /INV-0417/ }).check();
    await invoice.locator('[data-action="run"]').click();
    await invoice.getByLabel("Corrected printed total (₱)").fill("4.5k");
    await invoice.locator('[data-action="apply-correction"]').click();
    await expect(invoice.getByText("Enter a whole peso amount, like 4,500.")).toBeVisible();
    await invoice.locator('[data-action="engineering"]').click();
    await page.locator('[data-demo="search"] label:has(input[data-question="q-budget"])').click();
    const stock = page.locator('[data-demo="inventory"]');
    await stock.locator('[data-action="deliver"]').click();
    await stock.locator('[data-action="deliver"]').click();
    await expect(stock.getByTestId("inventory-status")).toContainText("already applied");
    await openDisclosures(page);
    expect(await overflowOf(page)).toBeLessThanOrEqual(0);
    expect(await brokenWords(page)).toEqual([]);
    await context.close();
  });
}

test("at 200% zoom (180 CSS px) the keyboard reaches every control on screen, without sideways scrolling", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "sets its own viewport; runs once");
  const context = await zoomed(browser, 180, 390);
  const page = await context.newPage();
  for (const path of ["/lab", "/work/document-processing", "/work/enterprise-search"]) {
    await page.goto(path);
    await openDisclosures(page);
    let stops = 0;
    for (let i = 0; i < 400; i++) {
      await page.keyboard.press("Tab");
      const f = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body || el.dataset.kbSeen) return null; // left the page, or came round again
        el.dataset.kbSeen = "1";
        const r = el.getBoundingClientRect();
        const name = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
        return { name: `${el.tagName.toLowerCase()} “${name}”`, left: r.left, right: r.right, scrollX: window.scrollX, vw: document.documentElement.clientWidth };
      });
      if (!f) break;
      stops++;
      expect(f.scrollX, `${path}: ${f.name}`).toBe(0);
      expect(f.left, `${path}: ${f.name}`).toBeGreaterThanOrEqual(-1);
      expect(f.right, `${path}: ${f.name}`).toBeLessThanOrEqual(f.vw + 1);
    }
    expect(stops, path).toBeGreaterThan(15);
  }
  await context.close();
});

test("a data table too wide for the screen scrolls in its own box, by keyboard too; on desktop it adds no tab stop", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "sets its own viewport; runs once");
  const narrow = await zoomed(browser, 180, 390);
  const page = await narrow.newPage();
  await page.goto("/work/enterprise-search#try");
  const search = page.locator('[data-demo="search"]');
  await search.getByText("Inspect the ranking").click();
  const ranking = search.getByRole("region", { name: "Top candidate passages" });
  await expect(ranking).toHaveAttribute("tabindex", "0");
  await ranking.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => ranking.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollX)).toBe(0);
  await page.goto("/work/inventory-operations#try");
  await expect(page.locator('[data-demo="inventory"]').getByRole("region", { name: "Stock ledger (sample)" })).toHaveAttribute("tabindex", "0");
  await narrow.close();

  const wide = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const desk = await wide.newPage();
  await desk.goto("/work/enterprise-search#try");
  const deskSearch = desk.locator('[data-demo="search"]');
  await deskSearch.getByText("Inspect the ranking").click();
  const deskRanking = deskSearch.getByRole("region", { name: "Top candidate passages" });
  await expect(deskRanking).toBeVisible();
  await expect(deskRanking).not.toHaveAttribute("tabindex", /.*/);
  await wide.close();
});

test("interactive controls meet the 44px target size", async ({ page }) => {
  await page.goto("/work/document-processing#try");
  const sizes = await page.evaluate(() => {
    const sel = '[data-demo="invoice"] button, [data-demo="invoice"] label:has(input[type=radio]), a[data-booking-link]';
    return Array.from(document.querySelectorAll<HTMLElement>(sel))
      .filter((el) => el.offsetParent !== null)
      .map((el) => ({ t: (el.textContent ?? "").trim().slice(0, 30), h: el.getBoundingClientRect().height }));
  });
  const small = sizes.filter((s) => s.h < 44);
  expect(small).toEqual([]);
});
