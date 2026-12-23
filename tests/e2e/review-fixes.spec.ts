import { expect, test, type Page } from "@playwright/test";
import { PH_MOBILE } from "../private";

/* Regressions for Codex's design review (handoff/REVIEW.md, 21 Dec 2026).
   Every test creates its own viewport, so the file runs once (desktop project). */
test.skip(({ isMobile }) => isMobile, "each test sets its own viewport");

type Box = { top: number; bottom: number; left: number; right: number };
const overlaps = (a: Box, b: Box) =>
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5;

async function engineeringOpen(page: Page, root: string, fault: "clean" | "error" | "duplicate") {
  const demo = page.locator(root);
  if (fault === "error") await demo.getByRole("radio", { name: "₱4,950" }).check();
  if (fault === "duplicate") await demo.getByRole("radio", { name: /INV-0417/ }).check();
  await demo.locator('[data-action="run"]').click();
  await demo.locator('[data-action="engineering"]').click();
  await expect(demo.locator('[data-part="engineering"]')).toBeVisible();
}

const layout = (page: Page, root: string) =>
  page.evaluate((root) => {
    const demo = document.querySelector(root)!;
    const r = (el: Element | null) => {
      const b = el!.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, left: b.left, right: b.right };
    };
    return {
      intro: r(demo.querySelector('[data-part="intro"]')),
      eng: r(demo.querySelector('[data-part="engineering"]')),
      engTitle: r(demo.querySelector('[data-part="engineering"] h3')),
      header: r(document.querySelector("header")),
      vh: window.innerHeight,
    };
  }, root);

const P0_CASES: [number, number, "clean" | "error" | "duplicate", "light" | "dark"][] = [];
for (const [w, h] of [
  [1440, 900],
  [1024, 768],
  [390, 844],
])
  for (const fault of ["clean", "error", "duplicate"] as const) P0_CASES.push([w, h, fault, "light"]);
P0_CASES.push([1440, 900, "error", "dark"], [390, 844, "duplicate", "dark"]);

test.describe("P0 · the sticky demo intro never covers the engineering diagram", () => {
  for (const [w, h, fault, scheme] of P0_CASES) {
    test(`${w}px, ${fault} state, ${scheme}, scrolling down and back`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", colorScheme: scheme });
      const page = await context.newPage();
      await page.goto("/work/document-processing#try");
      await engineeringOpen(page, "#try", fault);
      const start = await page.evaluate(() => {
        const e = document.querySelector('#try [data-part="engineering"]')!.getBoundingClientRect();
        return { top: e.top + window.scrollY, bottom: e.bottom + window.scrollY };
      });
      const positions: number[] = [];
      for (let y = start.top - h; y <= start.bottom; y += 120) positions.push(Math.max(0, Math.round(y)));
      for (const y of [...positions, ...positions.slice().reverse()]) {
        await page.evaluate((y) => window.scrollTo(0, y), y);
        const l = await layout(page, "#try");
        // Only what is actually on screen matters.
        const onScreen = (b: Box) => b.bottom > 0 && b.top < l.vh;
        if (onScreen(l.intro) && onScreen(l.eng)) expect(overlaps(l.intro, l.eng), `intro over diagram at y=${y}`).toBe(false);
      }
      // Reached by anchor/focus, the diagram heading sits fully below the header.
      await page.locator('#try [data-part="engineering"] h3').scrollIntoViewIfNeeded();
      await page.evaluate(() => document.querySelector('#try [data-part="engineering"]')!.scrollIntoView({ block: "start" }));
      const l = await layout(page, "#try");
      expect(l.engTitle.top).toBeGreaterThanOrEqual(l.header.bottom - 0.5);
      // Choosing each event in the history redraws the diagram; it stays clear too.
      const events = page.locator("#try button[aria-pressed]");
      const count = await events.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        await events.nth(i).click();
        await expect(events.nth(i)).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator('#try [data-testid="engineering-diagram"]')).toHaveAttribute("data-has-selection", "true");
        await page.evaluate(() => document.querySelector('#try [data-part="engineering"]')!.scrollIntoView({ block: "start" }));
        const s = await layout(page, "#try");
        expect(s.engTitle.top, `heading after selecting event ${i}`).toBeGreaterThanOrEqual(s.header.bottom - 0.5);
        if (s.intro.bottom > 0 && s.intro.top < s.vh) expect(overlaps(s.intro, s.eng), `intro over diagram after event ${i}`).toBe(false);
      }
      await context.close();
    });
  }
});

test.describe("P1 · phones: the flagged source, result and next action stay close", () => {
  for (const width of [360, 390]) {
    test(`${width}px: mismatch, find the highlighted total, fix and rerun`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.goto("/work/document-processing#try");
      const demo = page.locator("#try");
      await demo.getByRole("radio", { name: "₱4,950" }).check();
      const run = demo.locator('[data-action="run"]');
      await run.tap();
      // No focus is stolen on state change.
      expect(await page.evaluate(() => document.activeElement?.getAttribute("data-action"))).toBe("run");
      const status = demo.getByTestId("invoice-status");
      await expect(status).toContainText("Needs review");
      // Bring the result to the top of the screen: the next action (the
      // correction) must fit in the same viewport.
      await status.evaluate((el) => {
        const header = document.querySelector("header")!.getBoundingClientRect().height;
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - header - 12);
      });
      await expect(status).toBeInViewport({ ratio: 1 });
      await expect(demo.getByLabel("Corrected printed total (₱)")).toBeInViewport({ ratio: 1 });
      await expect(demo.locator('[data-action="apply-correction"]')).toBeInViewport({ ratio: 1 });
      // A way back to the flagged source.
      await demo.getByRole("link", { name: /View highlighted total/ }).tap();
      await expect(demo.locator('[data-field="printedTotal"]')).toBeInViewport();
      await expect(demo.locator('[data-field="printedTotal"]')).toContainText("Needs review");
      const field = await demo.locator('[data-field="printedTotal"]').boundingBox();
      const header = await page.getByRole("banner").boundingBox();
      expect(field!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1);
      // Fix and rerun.
      await demo.getByLabel("Corrected printed total (₱)").fill("4500");
      await demo.locator('[data-action="apply-correction"]').tap();
      await expect(status).toContainText("Ready to approve");
      await context.close();
    });
  }

  test("390px, keyboard only: mismatch, view the highlighted total, fix and rerun", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto("/work/document-processing#try");
    const demo = page.locator("#try");
    const active = () => page.evaluate(() => document.activeElement?.getAttribute("data-action") ?? document.activeElement?.tagName);
    async function tabTo(selector: string) {
      for (let i = 0; i < 25; i++) {
        if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return;
        await page.keyboard.press("Tab");
      }
      throw new Error(`Tab never reached ${selector}`);
    }
    // Arrow keys move within the printed-total radio group.
    await demo.getByRole("radio", { name: "₱4,500" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(demo.getByRole("radio", { name: "₱4,950" })).toBeChecked();
    await tabTo('#try [data-action="run"]');
    await page.keyboard.press("Enter");
    const status = demo.getByTestId("invoice-status");
    await expect(status).toContainText("Needs review");
    expect(await active()).toBe("run");
    // Follow the link back to the flagged source.
    await tabTo('#try [data-action="view-source"]');
    await page.keyboard.press("Enter");
    const field = demo.locator('[data-field="printedTotal"]');
    await expect(field).toBeInViewport();
    const box = await field.boundingBox();
    const header = await page.getByRole("banner").boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1);
    // Onward to the correction, type it, submit with Enter.
    await tabTo('#try input[inputmode="numeric"]');
    await page.keyboard.type("4500");
    await page.keyboard.press("Enter");
    await expect(status).toContainText("Ready to approve");
    await context.close();
  });

  test("duplicate-only and combined faults stay distinct on phones", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto("/work/document-processing#try");
    const demo = page.locator("#try");
    await demo.getByRole("radio", { name: /INV-0417/ }).check();
    await demo.locator('[data-action="run"]').tap();
    await expect(demo.getByRole("link", { name: /View highlighted ID/ })).toBeVisible();
    await expect(demo.getByRole("link", { name: /View highlighted total/ })).toHaveCount(0);
    await demo.getByRole("radio", { name: "₱4,950" }).check();
    await demo.locator('[data-action="run"]').tap();
    await expect(demo.getByRole("link", { name: /View highlighted ID/ })).toBeVisible();
    await expect(demo.getByRole("link", { name: /View highlighted total/ })).toBeVisible();
    await context.close();
  });
});

test.describe("P1 · case-study openings", () => {
  const SLUGS = ["document-processing", "enterprise-search", "inventory-operations", "workflow-agents", "saas-platform"];
  for (const [width, maxPx] of [
    [390, 42],
    [1440, 80],
  ]) {
    test(`${width}px: compact title, distinct composition per story`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage();
      const motifs = new Set<string>();
      for (const slug of SLUGS) {
        await page.goto(`/work/${slug}`);
        const size = await page.locator("h1").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
        expect(size, slug).toBeLessThanOrEqual(maxPx);
        const motif = await page.locator("header[data-motif]").getAttribute("data-motif");
        motifs.add(motif ?? "");
        // The media (player or illustration) starts within the second screen.
        const mediaTop = await page.locator("#media").evaluate((el) => el.getBoundingClientRect().top);
        expect(mediaTop, slug).toBeLessThan(900 * 1.6);
      }
      expect(motifs.size).toBe(5);
      await context.close();
    });
  }
});

test.describe("P1 · reconstructed video at phone size", () => {
  test("“Try demo” sits right under the player; step summaries are 16px+", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    for (const slug of ["document-processing", "enterprise-search", "inventory-operations"]) {
      await page.goto(`/work/${slug}`);
      const player = page.getByTestId("video-player");
      const frame = await player.locator("video").boundingBox();
      const tryLink = player.locator('[data-action="try-demo"]');
      await expect(tryLink).toBeVisible();
      const t = await tryLink.boundingBox();
      expect(t!.y - (frame!.y + frame!.height)).toBeLessThan(120);
      const sizes = await player.locator("ol li p").evaluateAll((ps) => ps.map((p) => parseFloat(getComputedStyle(p).fontSize)));
      expect(sizes.length).toBeGreaterThanOrEqual(4);
      for (const s of sizes) expect(s).toBeGreaterThanOrEqual(16);
      await tryLink.tap();
      await expect(page).toHaveURL(/#try$/);
    }
    await context.close();
  });
});

test.describe("P1 · the text-led steps follow playback", () => {
  test("390px: the step on screen is marked while the video plays", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto("/work/document-processing");
    const player = page.getByTestId("video-player");
    const steps = player.locator("ol > li");
    // Nothing is marked before playback starts.
    await expect(player.locator('[aria-current="step"]')).toHaveCount(0);
    await player.locator("video").evaluate((v: HTMLVideoElement) => {
      v.muted = true;
      return v.play();
    });
    await expect(steps.nth(0).locator("button")).toHaveAttribute("aria-current", "step");
    await expect(steps.nth(0)).toContainText("Now");
    // Seeking by chapter moves the marker; only one step is current.
    await steps.nth(2).locator("button").tap();
    await expect(steps.nth(2).locator("button")).toHaveAttribute("aria-current", "step");
    await expect(player.locator('[aria-current="step"]')).toHaveCount(1);
    // The tag is not part of the button's name.
    await expect(steps.nth(2).locator("button")).toHaveAccessibleName(/Inspect the hold/);
    await expect(steps.nth(2).locator("button")).not.toHaveAccessibleName(/Now/);
    await context.close();
  });
});

test.describe("P2 · navigation and résumé", () => {
  // v2: the chapter rail lives on the Lab (/lab); the home page has none.
  test("the rail shows the current chapter at 1440 without touching the copy", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/lab");
    await expect(page.getByTestId("rail-current")).toHaveText("Instrument");
    await page.goto("/lab#search");
    await expect(page.getByTestId("rail-current")).toHaveText("Search");
    const rail = await page.getByRole("navigation", { name: "Chapters" }).boundingBox();
    const copyLeft = await page.locator("#search").evaluate((el) => el.getBoundingClientRect().left);
    expect(rail!.x + rail!.width).toBeLessThan(copyLeft);
    await context.close();
  });

  for (const width of [1680, 1920]) {
    test(`the rail stays clear of the copy at ${width}; labels show where there is room`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: "reduce" });
      const page = await context.newPage();
      for (const id of ["demo", "search", "inventory"]) {
        await page.goto(`/lab#${id}`);
        const { railRight, labelsShown, copyLeft } = await page.evaluate((id) => {
          const nav = document.querySelector('nav[aria-label="Chapters"]')!;
          let railRight = 0;
          let labelsShown = 0;
          for (const el of nav.querySelectorAll("*")) {
            const cs = getComputedStyle(el);
            if (cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) continue;
            const b = el.getBoundingClientRect();
            if (b.width && b.height) railRight = Math.max(railRight, b.right);
          }
          for (const a of nav.querySelectorAll("a span:last-child")) if (parseFloat(getComputedStyle(a).opacity) > 0.95) labelsShown++;
          const c = document.querySelector(`#${id} .container`) ?? document.getElementById(id)!;
          const copyLeft = c.getBoundingClientRect().left + parseFloat(getComputedStyle(c).paddingLeft);
          return { railRight, labelsShown, copyLeft };
        }, id);
        // v2's 1600px grid leaves room for permanent labels only from 1840px.
        if (width >= 1840) expect(labelsShown, "labels visible without hover").toBeGreaterThan(0);
        else await expect(page.getByTestId("rail-current")).toBeVisible();
        expect(railRight, `rail vs copy in #${id}`).toBeLessThan(copyLeft);
      }
      await context.close();
    });
  }

  test("at 1440, keyboard focus or pointer on the rail names the chapter beside it, over nothing", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/lab");
    const nav = page.getByRole("navigation", { name: "Chapters" });
    const current = page.getByTestId("rail-current");
    const before = await nav.boundingBox();
    await expect(current).toHaveText("Instrument");
    const link = nav.getByRole("link").nth(2);
    await link.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await expect(current).toHaveText("Search");
    // No pop-out label over the copy; the rail keeps its size and place.
    await expect(link.locator("span").last()).toHaveCSS("opacity", "0");
    expect(await nav.boundingBox()).toEqual(before);
    await nav.getByRole("link").nth(3).hover();
    await expect(current).toHaveText("Inventory");
    expect(await nav.boundingBox()).toEqual(before);
    await context.close();
  });

  test("résumé contents links land below the header; print hides them", async ({ page }) => {
    await page.goto("/resume");
    const index = page.getByRole("navigation", { name: "Résumé contents" });
    await index.getByRole("link", { name: "Skills" }).click();
    const heading = await page.locator("#r-skills").boundingBox();
    const header = await page.getByRole("banner").boundingBox();
    expect(heading!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1);
    await page.emulateMedia({ media: "print" });
    await expect(index).toBeHidden();
    // Fixed elements repeat on every printed page: the skip link must not print.
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeHidden();
    const text = await page.locator("main").innerText();
    expect(text).not.toMatch(PH_MOBILE);
  });
});
