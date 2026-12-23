import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { PH_MOBILE, privateMarkers } from "../private";

const SLUGS = ["document-processing", "enterprise-search", "inventory-operations", "workflow-agents", "saas-platform"];
/** The card's address, as scripts/make-og.mjs recorded it. */
const CARD: { url: string } = JSON.parse(readFileSync(resolve(process.cwd(), "src", "content", "social-card.json"), "utf8"));
const cardUrl = new RegExp(`${CARD.url.replace(/[.]/g, "\\.")}$`);

test.describe("routes", () => {
  for (const path of ["/", "/work", "/lab", "/resume", ...SLUGS.map((s) => `/work/${s}`)]) {
    test(`${path} renders with one h1`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("main#main")).toBeVisible();
    });
  }

  test("unknown project slug is a 404", async ({ page }) => {
    const res = await page.goto("/work/not-a-real-project");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("isn’t on file");
  });

  test("sitemap and robots list the public routes", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const s of SLUGS) expect(sitemap).toContain(`/work/${s}`);
    expect(sitemap).toContain("/resume");
    expect(sitemap).toContain("/lab");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Allow: \//);
    expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);
  });

  test("home page carries accurate Person structured data and metadata", async ({ page }) => {
    await page.goto("/");
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
    expect(ld["@type"]).toBe("Person");
    expect(ld.name).toBe("Albert Jayson Dinglasan Arguelles");
    expect(ld.jobTitle).toBe("Staff Full Stack & AI Automation Engineer");
    expect(ld.sameAs).toContain("https://linkedin.com/in/albert-jayson-arguelles-8b26ba44a");
    expect(JSON.stringify(ld)).not.toMatch(PH_MOBILE);
    expect(JSON.stringify(ld)).not.toMatch(/telephone/i);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", cardUrl);
    await expect(page).toHaveTitle(/Albert Arguelles — Staff Full Stack & AI Automation Engineer/);
  });

  test("every page shares its own title and URL with the square-safe card; earlier cards are gone", async ({ page, request }) => {
    const pages: [string, RegExp][] = [
      ["/", /^Albert Arguelles — Staff Full Stack & AI Automation Engineer$/],
      ["/work", /^Work · Albert Arguelles$/],
      ["/lab", /^The Lab · Albert Arguelles$/],
      ["/resume", /^Résumé · Albert Arguelles$/],
      ["/work/document-processing", /^Document processing with automated validation$/],
    ];
    const meta = (key: string) => page.locator(`meta[property="${key}"], meta[name="${key}"]`).first();
    for (const [path, title] of pages) {
      await page.goto(path);
      await expect(meta("og:url"), path).toHaveAttribute("content", path === "/" ? /^https?:\/\/[^/]+\/?$/ : new RegExp(`^https?://[^/]+${path}$`));
      await expect(meta("og:title"), path).toHaveAttribute("content", title);
      await expect(meta("og:image"), path).toHaveAttribute("content", cardUrl);
      await expect(meta("og:image:width"), path).toHaveAttribute("content", "1200");
      await expect(meta("og:image:height"), path).toHaveAttribute("content", "630");
      await expect(meta("og:image:alt"), path).toHaveAttribute("content", "Albert Arguelles, Staff Full Stack & AI Automation Engineer");
      await expect(meta("twitter:card"), path).toHaveAttribute("content", "summary_large_image");
      await expect(meta("twitter:image"), path).toHaveAttribute("content", cardUrl);
    }
    const card = await request.get(CARD.url);
    expect(card.status()).toBe(200);
    expect(card.headers()["content-type"]).toBe("image/jpeg");
    const bytes = await card.body();
    const { format, width, height } = await sharp(bytes).metadata();
    expect([format, width, height]).toEqual(["jpeg", 1200, 630]);
    // The address is the cache version: it carries a hash of the served image.
    expect(CARD.url).toBe(`/og/v2-${createHash("sha256").update(bytes).digest("hex").slice(0, 10)}.jpg`);
    for (const retired of ["/og.jpg", "/og/v2.jpg"]) expect((await request.get(retired)).status(), retired).toBe(404);
  });

  test("refreshing a detail URL and going back both work", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("resume-work").getByRole("link", { name: "Enterprise search across 500,000+ documents", exact: true }).click();
    await expect(page).toHaveURL(/\/work\/enterprise-search$/);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Enterprise search");
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Albert");
  });

  test("the public résumé omits the phone number and street address", async ({ page }) => {
    await page.goto("/resume");
    const text = await page.locator("main").innerText();
    expect(text).toContain("Albert Jayson Dinglasan Arguelles");
    expect(text).toContain("albertjayson0421@gmail.com");
    expect(text).not.toMatch(PH_MOBILE);
    for (const marker of privateMarkers()) expect(text).not.toContain(marker);
  });
});
