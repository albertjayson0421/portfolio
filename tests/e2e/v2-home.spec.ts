import { expect, test } from "@playwright/test";

/*
 * v2 in production (handoff/DESIGN.md v2). SITES.md is empty, so the published
 * product count is zero: the "Selected work" state, never empty screens.
 * The populated wall is tested against fixture builds (*.fixture.spec.ts).
 */
const SLUGS = ["document-processing", "enterprise-search", "inventory-operations", "workflow-agents", "saas-platform"];

test.describe("home, zero approved products", () => {
  test("identity: name, exact role, pitch and supported proof — no product counts", async ({ page }, info) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Albert\s+Arguelles/);
    const hero = page.locator("#intro");
    await expect(hero).toContainText("Staff Full Stack & AI Automation Engineer");
    await expect(hero).toContainText("I build and evolve software products, from the interface to the systems behind them.");
    await expect(hero).toContainText("10+ years building software");
    await expect(page.getByTestId("proof-line")).toHaveCount(0);
    await expect(hero).not.toContainText(/\d+ products?/);
    await expect(hero.getByRole("link", { name: /View rundown/ })).toHaveCount(0);
    await expect(hero.getByRole("link", { name: /Explore the work/ })).toHaveAttribute("href", "#work");
    await expect(hero.getByRole("link", { name: "Résumé" })).toHaveAttribute("href", "/resume");
    await expect(hero.locator("a[data-booking-link]")).toHaveCount(1);
    if (info.project.name === "mobile") {
      // Phones: the direct booking bar under the header offers it; the hero doesn't repeat it.
      await expect(hero.locator("a[data-booking-link]")).toBeHidden();
      await expect(page.locator("a[data-booking-link]:visible").first()).toBeInViewport();
    } else {
      await expect(hero.locator("a[data-booking-link]")).toBeVisible();
    }
  });

  test("phones: the honest empty state follows the hero promptly", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "phone layout");
    await page.goto("/");
    const title = await page.locator("#work-title").boundingBox();
    // The "Selected work" heading starts on the first screen (390×844).
    expect(title!.y + title!.height).toBeLessThanOrEqual(844);
    for (const name of [/Explore the work/, /^Résumé$/]) {
      const box = await page.locator("#intro").getByRole("link", { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("selected work is the editorial empty state: no wall, filters, counts or spinners", async ({ page }) => {
    await page.goto("/");
    const work = page.locator("#work");
    await expect(work.getByRole("heading", { level: 2 })).toHaveText("Selected work");
    await expect(page.getByTestId("work-empty")).toHaveText("Detailed product stories are being prepared.");
    await expect(work.getByRole("link", { name: /Read the résumé/ })).toHaveAttribute("href", "/resume");
    await expect(work.getByRole("link", { name: /Explore the Lab/ })).toHaveAttribute("href", "/lab");
    await expect(page.getByTestId("control-room")).toHaveCount(0);
    await expect(page.locator("[data-screen], video, [role='progressbar']")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(/awaiting|permission|placeholder/i);
  });

  test("the five résumé systems are listed, labelled, and link to their case studies", async ({ page }) => {
    await page.goto("/");
    const list = page.getByTestId("resume-work");
    await expect(list).toContainText("From the résumé");
    await expect(list).toContainText("not live product pages");
    const items = list.locator("ol > li");
    await expect(items).toHaveCount(5);
    for (const slug of SLUGS) await expect(list.locator(`a[href="/work/${slug}"]`).first()).toBeVisible();
    await expect(list.getByRole("link", { name: /Try it in the Lab/ })).toHaveCount(3);
  });

  test("experience, the Lab and contact follow; the header links to the Lab", async ({ page }, info) => {
    await page.goto("/");
    await expect(page.locator("#experience")).toBeVisible();
    await expect(page.locator("#lab").getByRole("link", { name: /Open the Lab/ })).toHaveAttribute("href", "/lab");
    await expect(page.locator("#contact a[data-booking-link]")).toBeVisible();
    if (info.project.name === "desktop") {
      await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Lab" })).toHaveAttribute("href", "/lab");
    }
  });

  test("no fixture or sample data ships", async ({ request }) => {
    for (const path of ["/", "/work", "/lab", "/sitemap.xml"]) {
      const html = await (await request.get(path)).text();
      expect(html, path).not.toMatch(/Fixture ·|fixture-ledger|example\.(com|org|net)/);
    }
  });
});

test.describe("/work, zero approved products", () => {
  test("shows the editorial state and the résumé systems, no rundown table", async ({ page }) => {
    await page.goto("/work");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Selected work");
    await expect(page.getByTestId("work-empty")).toHaveText("Detailed product stories are being prepared.");
    await expect(page.getByTestId("rundown-table")).toHaveCount(0);
    await expect(page.getByTestId("resume-work").locator("ol > li")).toHaveCount(5);
    await expect(page.getByRole("link", { name: /Explore the Lab/ })).toHaveAttribute("href", "/lab");
  });
});

test.describe("the Lab", () => {
  test("holds the three reconstructions and links to their case studies", async ({ page }) => {
    await page.goto("/lab");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/The\s+Lab/);
    await expect(page.locator("#intro")).toContainText("sample data");
    for (const id of ["demo", "search", "inventory"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
    await page.locator('#demo [data-action="run"]').click();
    await expect(page.locator("#demo").getByTestId("invoice-status")).toContainText("Ready to approve");
    await page.locator('#inventory [data-action="deliver"]').click();
    await page.locator('#inventory [data-action="deliver"]').click();
    await expect(page.locator("#inventory").getByTestId("on-hand")).toContainText("64");
    for (const slug of SLUGS) await expect(page.locator(`main a[href="/work/${slug}"]`).first()).toBeVisible();
  });
});
