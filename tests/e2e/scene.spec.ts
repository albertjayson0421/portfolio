import { expect, test, type Page } from "@playwright/test";

/* The scroll scene runs only on the Lab (/lab), on wide screens with motion allowed. */
test.describe("scroll scene", () => {
  test.skip(({ isMobile }) => isMobile, "desktop only");

  const live = (page: Page) =>
    page.waitForFunction(() => document.documentElement.getAttribute("data-scene") === "live", null, { timeout: 20_000 });

  const sceneEnd = (page: Page) =>
    page.evaluate(() => {
      const demo = document.getElementById("demo")!;
      const header = document.querySelector("header")!;
      return demo.getBoundingClientRect().top + window.scrollY - header.getBoundingClientRect().height;
    });

  async function wheelTo(page: Page, target: number) {
    await page.mouse.move(720, 450);
    for (let i = 0; i < 600; i++) {
      const y = await page.evaluate(() => window.scrollY);
      const d = target - y;
      if (Math.abs(d) < 2) break;
      await page.mouse.wheel(0, Math.sign(d) * Math.min(Math.abs(d), 30));
      await page.waitForTimeout(40);
    }
    await page.waitForTimeout(400);
  }

  const paperVars = (page: Page) =>
    page.evaluate(() => {
      const p = document.querySelector<HTMLElement>("[data-scene-paper]")!;
      return { reveal: p.style.getPropertyValue("--sheet-reveal"), ink: p.style.getPropertyValue("--sheet-ink") };
    });

  test("goes live with one canvas and starts on the photographic still", async ({ page }) => {
    await page.goto("/lab");
    await live(page);
    await expect(page.locator("[data-scene-layer] canvas")).toHaveCount(1);
    await expect(page.locator("[data-scene-layer] canvas")).toHaveCSS("pointer-events", "none");
    await expect(page.locator("[data-scene-layer]")).toHaveCSS("pointer-events", "none");
    await expect(page.locator("[data-scene-layer]")).toHaveAttribute("aria-hidden", "true");
    // Name and role are real HTML on first paint.
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/The\s+Lab/);
  });

  test("“Try the invoice demo” jumps straight to the usable state and moves focus", async ({ page }) => {
    await page.goto("/lab");
    await live(page);
    await page.getByRole("link", { name: /Try the invoice demo/ }).click();
    await expect(page.locator("#demo-title")).toBeFocused();
    await expect(page).toHaveURL(/#demo$/);
    await expect.poll(() => paperVars(page)).toEqual({ reveal: "1", ink: "1" });
    await expect(page.locator("[data-scene-layer]")).toHaveCSS("visibility", "hidden");
    await page.locator('#demo [data-action="run"]').click();
    await expect(page.locator("#demo").getByTestId("invoice-status")).toContainText("Ready to approve");
  });

  test("the 3D sheet lands within 2 px of the HTML sheet", async ({ page }) => {
    await page.goto("/lab?scene-debug");
    await live(page);
    const end = await sceneEnd(page);
    await wheelTo(page, Math.round(end * 0.93));
    const r = await page.evaluate(() => {
      const s = (window as unknown as { __scene: { state: Record<string, unknown> } }).__scene.state;
      const p = document.querySelector("[data-scene-paper]")!.getBoundingClientRect();
      return {
        progress: s.progress as number,
        guard: s.guard as boolean,
        sheet: s.sheetScreenRect as { left: number; top: number; right: number; bottom: number } | null,
        paper: { left: p.left, top: p.top, right: p.right, bottom: p.bottom },
      };
    });
    expect(r.progress).toBeGreaterThan(0.9);
    expect(r.guard).toBe(false);
    expect(r.sheet).not.toBeNull();
    for (const k of ["left", "top", "right", "bottom"] as const) {
      expect(Math.abs(r.sheet![k] - r.paper[k]), `${k} edge`).toBeLessThanOrEqual(2);
    }
  });

  test("while the sheet is in flight only one sheet is visible", async ({ page }) => {
    await page.goto("/lab");
    await live(page);
    const end = await sceneEnd(page);
    await wheelTo(page, Math.round(end * 0.8));
    expect((await paperVars(page)).reveal).toBe("0"); // HTML sheet hidden, 3D sheet carries it
    await wheelTo(page, Math.round(end * 0.5));
    expect((await paperVars(page)).reveal).toBe("0");
  });

  test("fast reverse scrolling and anchor jumps leave a clean, deterministic state", async ({ page }) => {
    await page.goto("/lab");
    await live(page);
    await page.keyboard.press("End");
    await page.waitForTimeout(300);
    await page.keyboard.press("Home");
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("[data-scene-layer] canvas")).toHaveCount(1);
    await expect(page.locator("[data-scene-layer] picture")).toHaveCount(1); // one pinned still, no duplicates
    const layer = page.locator("[data-scene-layer]");
    await expect(layer).toHaveCSS("visibility", "visible");
    await page.goto("/lab#search");
    await live(page);
    await expect.poll(() => paperVars(page)).toEqual({ reveal: "1", ink: "1" });
    await expect(layer).toHaveCSS("visibility", "hidden");
  });

  test("the site motion switch turns the scene off and the choice persists", async ({ page }) => {
    await page.goto("/lab");
    await live(page);
    await page.locator("[data-motion-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    await expect(page.locator("html")).toHaveAttribute("data-scene", "static");
    await expect(page.locator("[data-scene-layer]")).toHaveCount(0);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-scene-layer]")).toHaveCount(0);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("uses the static composition: still image, no canvas, usable demo", async ({ page }) => {
    await page.goto("/lab");
    await expect(page.locator("html")).toHaveAttribute("data-scene", "static");
    await page.waitForTimeout(1500);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("[data-scene-img]")).toBeVisible();
    await expect(page.locator("[data-scene-paper]")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-scene-reason", "reduced-motion");
  });
});
