import { expect, test, type Page } from "@playwright/test";

/* Regressions for the owner's feedback of 21 Dec 2026: "in dark mode the
   images are broken" and "Show the engineering breaks the style".
   Every test sets its own viewport, so the file runs once (desktop project). */
test.skip(({ isMobile }) => isMobile, "each test sets its own viewport");

const live = (page: Page) =>
  page.waitForFunction(() => document.documentElement.getAttribute("data-scene") === "live", null, { timeout: 20_000 });

async function scrollSlowlyTo(page: Page, target: number) {
  for (let i = 0; i < 400; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (Math.abs(target - y) < 2) break;
    await page.evaluate((y) => window.scrollTo(0, y), y + Math.sign(target - y) * Math.min(40, Math.abs(target - y)));
    await page.waitForTimeout(25);
  }
  await page.waitForTimeout(400);
}

test.describe("dark theme", () => {
  test("no blank sheet crosses the page: the instrument fades in its plate, the invoice is complete", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1536, height: 864 }, colorScheme: "light" });
    // Chosen with the theme switch, as a visitor would.
    await context.addInitScript(() => localStorage.setItem("theme", "dark"));
    const page = await context.newPage();
    await page.goto("/lab");
    await live(page);
    const end = await page.evaluate(
      () => document.getElementById("demo")!.getBoundingClientRect().top + window.scrollY - document.querySelector("header")!.getBoundingClientRect().height,
    );
    const paper = page.locator("[data-scene-paper]");
    const canvas = page.locator("[data-scene-layer] > div").last();
    // Opening still works as in the light theme.
    await scrollSlowlyTo(page, Math.round(end * 0.3));
    expect(Number(await canvas.evaluate((el) => getComputedStyle(el).opacity))).toBeGreaterThan(0.9);
    // Where the light theme flies a blank sheet, nothing is drawn in the dark theme.
    for (const p of [0.75, 0.82, 0.88, 0.94]) {
      await scrollSlowlyTo(page, Math.round(end * p));
      expect(Number(await canvas.evaluate((el) => getComputedStyle(el).opacity)), `canvas at p=${p}`).toBe(0);
      await expect(paper).toHaveCSS("opacity", "1");
      expect(await paper.evaluate((el) => el.style.getPropertyValue("--sheet-ink"))).toBe("1");
    }
    await context.close();
  });

  test("outcome cards and drawn illustrations follow the theme", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(() => localStorage.setItem("theme", "dark"));
    const page = await context.newPage();
    const luminance = (rgb: string) => {
      const [r, g, b] = rgb.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const slug of ["document-processing", "saas-platform"]) {
      await page.goto(`/work/${slug}`);
      const card = page.locator("header[data-motif] figure, header[data-motif] [class*='card']").first();
      const bg = await card.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(luminance(bg), `${slug} card background ${bg}`).toBeLessThan(80);
    }
    // Every drawn illustration on the page sits on a dark studio.
    for (const slug of ["saas-platform", "workflow-agents"]) {
      await page.goto(`/work/${slug}`);
      const stops = page.locator("svg radialGradient stop:first-child");
      expect(await stops.count(), slug).toBeGreaterThan(0);
      for (const color of await stops.evaluateAll((els) => els.map((el) => getComputedStyle(el).stopColor))) {
        expect(luminance(color), `${slug} backdrop ${color}`).toBeLessThan(80);
      }
    }
    await context.close();
  });
});

test.describe("“Show the engineering”", () => {
  for (const [w, h, theme] of [
    [1024, 768, "light"],
    [1280, 720, "dark"],
    [1536, 864, "light"],
  ] as const) {
    test(`${w}×${h} ${theme}: reaching the button keeps the flagged invoice in view; the diagram opens below`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: w, height: h } });
      await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const page = await context.newPage();
      await page.goto("/work/document-processing#try");
      const demo = page.locator("#try");
      await demo.getByRole("radio", { name: "₱4,950" }).check();
      await demo.locator('[data-action="run"]').click();
      // Scroll the way a person does: until the button is just above the bottom edge.
      await page.evaluate(() => {
        const b = document.querySelector('#try [data-action="engineering"]')!.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + b.bottom - window.innerHeight + 40);
      });
      const button = demo.locator('[data-action="engineering"]');
      await expect(button).toBeInViewport({ ratio: 1 });
      // The sheet, with its flagged total, is beside the button rather than scrolled away.
      await expect(demo.locator('[data-part="paper"]')).toBeInViewport({ ratio: 0.9 });
      await expect(demo.locator('[data-field="printedTotal"]')).toBeInViewport({ ratio: 1 });
      const y = await page.evaluate(() => window.scrollY);
      await button.click();
      await expect(button).toHaveText("Hide the engineering");
      // Opening does not move the page; the diagram heading follows directly below.
      expect(await page.evaluate(() => window.scrollY)).toBe(y);
      const heading = demo.locator('[data-part="engineering"] h3');
      await expect(heading).toBeVisible();
      const [b, hd] = await Promise.all([button.boundingBox(), heading.boundingBox()]);
      expect(hd!.y).toBeGreaterThan(b!.y);
      expect(hd!.y - (b!.y + b!.height)).toBeLessThan(200);
      await context.close();
    });
  }
});
