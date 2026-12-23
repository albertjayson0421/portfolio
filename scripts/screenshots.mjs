#!/usr/bin/env node
/**
 * v2 review screenshots → ../handoff/screens/ (handoff/DESIGN.md v2,
 * "Implementation acceptance": 360/390/768/1440/1920 in both themes, empty and
 * populated, poster/playing/error, program, print and portrait-player states).
 *
 *   npm run build && npm run build:fixtures
 *   npm run start                                   (production, :3000)
 *   PORTFOLIO_FIXTURE=ten npx next start -p 3201     (and few :3202, one :3203, two :3204)
 *   npm run screens
 *
 * Populated states come from TEST-ONLY fixture builds (names say "Fixture",
 * media is a synthetic test pattern); every such file is named "fixture-…".
 * Viewport captures unless the name says "fullpage".
 */
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { waitForServer } from "./lib/wait-for-server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.resolve(root, "..", "handoff", "screens");
const MEDIA = path.join(root, "tests", "fixtures", "media");
const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const FIX = { ten: "http://localhost:3201", few: "http://localhost:3202", one: "http://localhost:3203", two: "http://localhost:3204" };
const ARGS = ["--force-color-profile=srgb", "--disable-smooth-scrolling", "--hide-scrollbars"];
const WIDTHS = [
  [360, 780],
  [390, 844],
  [768, 1024],
  [1440, 900],
  [1920, 1080],
];

await waitForServer(`${BASE}/`);
for (const url of Object.values(FIX)) await waitForServer(`${url}/`);
await fs.mkdir(OUT, { recursive: true });
const shots = [];
let group = "";
const section = (name) => (group = name);

/* A phone at 200% page zoom lays out at half its width: 390 → 195, 360 → 180 CSS px. */
const ZOOM_200 = [
  [390, 195, 422],
  [360, 180, 390],
];

async function withPage(browser, opts, fn) {
  const context = await browser.newContext({
    viewport: { width: opts.width, height: opts.height ?? 900 },
    deviceScaleFactor: opts.dpr ?? (opts.width < 768 ? 2 : 1),
    colorScheme: opts.scheme ?? "light",
    reducedMotion: opts.reducedMotion ?? "no-preference",
    isMobile: opts.width < 768,
    hasTouch: opts.width < 768,
  });
  await context.route("**/fixtures/media/**", (route) => {
    const file = path.join(MEDIA, new URL(route.request().url()).pathname.replace(/^\/fixtures\/media\//, ""));
    return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: "" });
  });
  const page = await context.newPage();
  try {
    await fn(page);
  } finally {
    await context.close();
  }
}

async function snap(page, name, note, opts = {}) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: Boolean(opts.fullPage) });
  shots.push({ name: `${name}.png`, note, group });
  console.log(`✓ ${name}.png`);
}

async function open(page, url, wait = 700) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(wait);
}

async function toId(page, id, offset = 0) {
  await page.evaluate(
    ({ id, offset }) => {
      const el = document.getElementById(id);
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - header - offset);
    },
    { id, offset },
  );
  await page.waitForTimeout(700);
}

async function toSel(page, selector, offset = 8) {
  await page.evaluate(
    ({ selector, offset }) => {
      const el = document.querySelector(selector);
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - header - offset);
    },
    { selector, offset },
  );
  await page.waitForTimeout(500);
}

async function wheelTo(page, target) {
  await page.mouse.move(720, 450);
  for (let i = 0; i < 800; i++) {
    const y = await page.evaluate(() => window.scrollY);
    const d = target - y;
    if (Math.abs(d) < 2) break;
    await page.mouse.wheel(0, Math.sign(d) * Math.min(Math.abs(d), 30));
    await page.waitForTimeout(35);
  }
  await page.waitForTimeout(500);
}

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ARGS });
try {
  /* ---- Production: zero approved products ------------------------------ */
  section("Production · home with zero approved products (the live state today)");
  for (const [width, height] of WIDTHS) {
    for (const scheme of ["light", "dark"]) {
      await withPage(browser, { width, height, scheme }, async (page) => {
        await open(page, `${BASE}/`);
        await snap(page, `${width}-${scheme}-home`, `Home, first screen: identity, pitch, proof (${width}, ${scheme})`);
        await toId(page, "work", 8);
        await snap(page, `${width}-${scheme}-home-selected-work`, `“Selected work”: “Detailed product stories are being prepared.”, then the five résumé systems (${width}, ${scheme})`);
      });
    }
  }
  await withPage(browser, { width: 1440, height: 900 }, async (page) => {
    await open(page, `${BASE}/`);
    await snap(page, "1440-light-home-fullpage", "Whole home page, zero products (full page)", { fullPage: true });
    await open(page, `${BASE}/work`);
    await snap(page, "1440-light-work-zero", "/work with zero products: editorial state + résumé systems");
  });
  await withPage(browser, { width: 390, height: 844 }, async (page) => {
    await open(page, `${BASE}/`);
    await snap(page, "390-light-home-fullpage", "Whole home page at 390, zero products (full page)", { fullPage: true });
  });

  section("Production · phones at 200% page zoom, 320px, and the menu below 360px");
  for (const [device, width, height] of ZOOM_200) {
    for (const scheme of ["light", "dark"]) {
      await withPage(browser, { width, height, dpr: 4, scheme }, async (page) => {
        await open(page, `${BASE}/`);
        await snap(page, `${device}-zoom200-${scheme}-home`, `Home on a ${device}px phone at 200% zoom (${width} CSS px): menu, booking and name stay on screen (${scheme})`);
      });
    }
  }
  await withPage(browser, { width: 320, height: 568 }, async (page) => {
    await open(page, `${BASE}/`);
    await snap(page, "320-light-home", "Home at 320px (the reflow width): no sideways scrolling");
    await page.locator("header summary").click();
    await page.waitForTimeout(300);
    await snap(page, "320-light-menu", "Below 360px the theme switch moves into the menu");
  });

  section("Production · the Lab and the résumé case studies on a phone at 200% zoom (180–195 CSS px)");
  await withPage(browser, { width: 180, height: 390, dpr: 4 }, async (page) => {
    await open(page, `${BASE}/work/inventory-operations`);
    await snap(page, "360-zoom200-light-case-study", "Case study on a 360px phone at 200% zoom (180 CSS px): the title shrinks until its longest word fits; nothing scrolls sideways");
    await toSel(page, "article header [data-motif]");
    await snap(page, "360-zoom200-light-case-study-ledger", "Its ledger card: number, label and figure one under another, every word inside the card");
    await open(page, `${BASE}/work/document-processing`);
    await toSel(page, "[id$='-chapters']");
    await snap(page, "360-zoom200-light-case-study-chapters", "Video chapters: the time sits under each title, the step text uses the full width");
    await open(page, `${BASE}/lab`);
    const invoice = page.locator('[data-demo="invoice"]');
    await invoice.getByRole("radio", { name: "₱4,950" }).check();
    await invoice.getByRole("radio", { name: /INV-0417/ }).check();
    await invoice.locator('[data-action="run"]').click();
    await toSel(page, '[data-demo="invoice"] dl', 16);
    await snap(page, "360-zoom200-light-lab-invoice-sheet", "Lab invoice after a run: each detail's label above its value, then the line items with a gap before each amount");
    await toSel(page, '[data-demo="invoice"] fieldset', 8);
    await snap(page, "360-zoom200-light-lab-invoice-choices", "Lab invoice controls: the two choices stack, so each option keeps its label on one line (48px targets)");
    await page.locator('[data-demo="search"] details').evaluate((d) => (d.open = true));
    await toSel(page, '[data-demo="search"] [role="region"]', 40);
    await snap(page, "360-zoom200-light-lab-ranking", "“Inspect the ranking”: the data table scrolls sideways inside its own box (shadow on the side with more columns); the page does not");
    const stock = page.locator('[data-demo="inventory"]');
    await stock.locator('[data-action="deliver"]').click();
    await stock.locator('[data-action="deliver"]').click();
    await toSel(page, '[data-demo="inventory"] [role="region"]', 16);
    await snap(page, "360-zoom200-light-lab-ledger", "Stock ledger after a duplicate delivery: it keeps its 360px-phone layout and scrolls inside its box");
  });
  await withPage(browser, { width: 180, height: 390, dpr: 4, scheme: "dark" }, async (page) => {
    await open(page, `${BASE}/lab`);
    await page.locator('[data-demo="search"] details').evaluate((d) => (d.open = true));
    await toSel(page, '[data-demo="search"] [role="region"]', 40);
    await snap(page, "360-zoom200-dark-lab-ranking", "The ranking table's scroll box in the dark theme");
  });
  await withPage(browser, { width: 195, height: 422, dpr: 4 }, async (page) => {
    await open(page, `${BASE}/work/document-processing`);
    await toSel(page, "article header [data-motif]");
    await snap(page, "390-zoom200-light-case-study-fields", "A 390px phone at 200% zoom (195 CSS px): the “fields checked” card, label and tick above each figure");
  });

  section("Production · the Lab (instrument scene + three reconstructions)");
  for (const scheme of ["light", "dark"]) {
    await withPage(browser, { width: 1440, height: 900, scheme }, async (page) => {
      await open(page, `${BASE}/lab`);
      await page.waitForFunction(() => document.documentElement.getAttribute("data-scene") === "live", null, { timeout: 20000 });
      await snap(page, `1440-${scheme}-lab`, `Lab opening: the instrument still, scene live (${scheme})`);
      const end = await page.evaluate(() => {
        const demo = document.getElementById("demo");
        return demo.getBoundingClientRect().top + window.scrollY - document.querySelector("header").getBoundingClientRect().height;
      });
      await wheelTo(page, Math.round(end * 0.48));
      await snap(page, `1440-${scheme}-lab-p48`, `Lab scene mid-way, p≈0.48 (${scheme})`);
      await wheelTo(page, Math.round(end));
      await snap(page, `1440-${scheme}-lab-demo`, `Lab: the invoice demo after the scene (${scheme})`);
      await toId(page, "search", 8);
      await snap(page, `1440-${scheme}-lab-search`, `Lab: evidence-gated search (${scheme})`);
    });
  }
  await withPage(browser, { width: 390, height: 844 }, async (page) => {
    await open(page, `${BASE}/lab`);
    await snap(page, "390-light-lab", "Lab at 390: still image, no scene on phones");
  });

  section("Production · résumé-based case study and résumé (unchanged)");
  await withPage(browser, { width: 1440, height: 900 }, async (page) => {
    await open(page, `${BASE}/work/document-processing`);
    await snap(page, "1440-light-case-study", "Résumé-based case study (v1 page, kept)");
    await open(page, `${BASE}/resume`);
    await snap(page, "1440-light-resume", "Résumé");
  });

  /* ---- Fixture builds: populated states (TEST-ONLY data) ---------------- */
  section("FIXTURE (test-only data) · the wall at every width");
  for (const [width, height] of WIDTHS) {
    for (const scheme of ["light", "dark"]) {
      await withPage(browser, { width, height, scheme }, async (page) => {
        await open(page, `${FIX.ten}/`, 2500);
        await toId(page, "work", 8);
        await page.waitForTimeout(1800);
        await snap(page, `fixture-${width}-${scheme}-wall`, `${width < 768 ? "Channel guide" : "Wall"}, ten fixture products (${width}, ${scheme})`);
      });
    }
  }
  await withPage(browser, { width: 1440, height: 900 }, async (page) => {
    await open(page, `${FIX.ten}/`);
    await snap(page, "fixture-1440-light-home", "Home with products: proof line from published records, “View rundown”");
  });

  section("FIXTURE (test-only data) · monitor and program states, 1440");
  await withPage(browser, { width: 1440, height: 900, reducedMotion: "reduce" }, async (page) => {
    await open(page, `${FIX.ten}/`);
    await toId(page, "work", 8);
    await snap(page, "fixture-1440-light-posters", "Reduced motion: posters only, no pause control, nothing plays");
  });
  await withPage(browser, { width: 1440, height: 900 }, async (page) => {
    await open(page, `${FIX.ten}/`, 2500);
    await toId(page, "work", 8);
    await page.waitForTimeout(1500);
    await snap(page, "fixture-1440-light-playing", "Previews playing: at most four at once, posters elsewhere; slates for no media, text-only and a failed poster");
    await page.getByRole("button", { name: "Select Fixture · Clinic booking site" }).hover();
    await page.waitForTimeout(400);
    await snap(page, "fixture-1440-light-preview-hover", "Hover / focus: the lower third (purpose + up to two technologies)");
    await page.getByRole("button", { name: "Select Fixture · Clinic booking site" }).click();
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector("[data-testid=program]").scrollIntoView({ block: "center" }));
    await page.waitForTimeout(500);
    await snap(page, "fixture-1440-light-program", "Program after a take: facts, capture date, live link (checked URL)");
    await page.getByTestId("program").getByRole("button", { name: /Watch recording/ }).click();
    await page.waitForTimeout(1800);
    await snap(page, "fixture-1440-light-program-watching", "“Watch recording”: native player in the program; the wall's previews pause");
  });
  await withPage(browser, { width: 1440, height: 900 }, async (page) => {
    await open(page, `${FIX.ten}/`);
    await page.getByRole("button", { name: "Select Fixture · Inventory sync" }).click();
    await page.evaluate(() => document.querySelector("[data-testid=program]").scrollIntoView({ block: "center" }));
    await page.waitForTimeout(500);
    await snap(page, "fixture-1440-light-error", "Failed poster: “Preview unavailable” slate, no Watch button");
    await page.getByRole("button", { name: /Select Fixture · Support assistant/ }).click();
    await page.waitForTimeout(400);
    await snap(page, "fixture-1440-light-anonymous", "Anonymous permission: text-only panel, no domain, link, screen or recording");
  });
  section("FIXTURE (test-only data) · filter scope: filtered counts vs the portfolio-wide line");
  for (const scheme of ["light", "dark"]) {
    await withPage(browser, { width: 1440, height: 900, scheme }, async (page) => {
      await open(page, `${FIX.ten}/?tech=react`, 1500);
      await toId(page, "work", 8);
      await snap(page, `fixture-1440-${scheme}-tech`, `All + a technology: “6 matching products · 4 hidden”, option counts, “Across all products with a listed stack: React in 6 of 9” (${scheme})`);
      await open(page, `${FIX.ten}/?category=business-systems&tech=react`, 1500);
      await toId(page, "work", 8);
      await snap(page, `fixture-1440-${scheme}-filtered`, `Category + technology from the URL: “2 matching products”, “React (2)”, the portfolio-wide line unchanged (${scheme})`);
      await open(page, `${FIX.ten}/?category=commerce&tech=python`);
      await toId(page, "work", 8);
      await snap(page, `fixture-1440-${scheme}-no-results`, `Zero results: “0 matching products”, “Python (0)”, portfolio-wide line labelled as such, reset (${scheme})`);
    });
  }

  section("FIXTURE (test-only data) · one, two, four and ten products at 768 / 1440 / 1920");
  const COMPOSITIONS = [
    ["one", "one", "One product: featured on its own, no wall tile, counts or filters"],
    ["two", "two", "Two products: tiles side by side, at most 440px, no empty slots"],
    ["few", "four", "Four products: one full row (two rows of two at 768); stack finder hidden (one listed stack)"],
  ];
  for (const [fixture, name, note] of COMPOSITIONS) {
    for (const [width, height] of [
      [768, 1024],
      [1440, 900],
      [1920, 1080],
    ]) {
      await withPage(browser, { width, height }, async (page) => {
        await open(page, `${FIX[fixture]}/`, 1500);
        await toId(page, "work", 8);
        await page.waitForTimeout(600);
        await snap(page, `fixture-${width}-light-${name}`, `${note} (${width}; ten at this width: fixture-${width}-light-wall)`);
      });
    }
  }

  section("FIXTURE (test-only data) · the phone guide at 200% zoom");
  for (const [device, width, height] of ZOOM_200) {
    await withPage(browser, { width, height, dpr: 4 }, async (page) => {
      await open(page, `${FIX.ten}/`);
      await toId(page, "work", 8);
      await snap(page, `fixture-${device}-zoom200-light-guide`, `Guide on a ${device}px phone at 200% zoom (${width} CSS px): stacked heading, full-width finder, rows`);
    });
  }

  section("FIXTURE (test-only data) · product pages");
  for (const scheme of ["light", "dark"]) {
    await withPage(browser, { width: 1440, height: 900, scheme }, async (page) => {
      await open(page, `${FIX.ten}/work/fixture-ledger`);
      await snap(page, `fixture-1440-${scheme}-product`, `Product page: title and outcome lead, player 7 cols, facts 5 (${scheme})`);
    });
  }
  await withPage(browser, { width: 390, height: 844 }, async (page) => {
    await open(page, `${FIX.ten}/work/fixture-ledger`);
    await page.getByRole("button", { name: /Play phone recording/ }).click();
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector("[data-testid=product-player]").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(400);
    await snap(page, "fixture-390-light-portrait-player", "Phone: portrait recording, 9:19.5, ≤70svh, contained, playing");
    await open(page, `${FIX.ten}/work/fixture-intake`);
    await page.evaluate(() => document.querySelector("[data-testid=product-player]").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(400);
    await snap(page, "fixture-390-light-desktop-fallback", "Phone, no phone recording: desktop recording + visible text steps");
  });

  section("FIXTURE (test-only data) · rundown");
  for (const scheme of ["light", "dark"]) {
    await withPage(browser, { width: 1440, height: 900, scheme }, async (page) => {
      await open(page, `${FIX.ten}/work`);
      await snap(page, `fixture-1440-${scheme}-rundown`, `Rundown table: only supplied columns, em dash for gaps (${scheme})`);
    });
  }
  await withPage(browser, { width: 390, height: 844 }, async (page) => {
    await open(page, `${FIX.ten}/work`);
    await snap(page, "fixture-390-light-rundown", "Rundown on a phone: labelled stacked list");
  });
  await withPage(browser, { width: 794, height: 1123, dpr: 1 }, async (page) => {
    await open(page, `${FIX.ten}/work`);
    await page.emulateMedia({ media: "print" });
    await page.waitForTimeout(300);
    await snap(page, "fixture-print-rundown-fullpage", "Rundown printed (A4 width): link column dropped, each live address on its own line under its product, 10pt minimum", { fullPage: true });
    await page.pdf({ path: path.join(OUT, "fixture-rundown-print-a4.pdf"), format: "A4", preferCSSPageSize: true });
    shots.push({ name: "fixture-rundown-print-a4.pdf", note: "The rundown printed to an A4 PDF by Chrome (fixture data): the file to inspect for print", group });
  });

  /* ---- The social card, exactly as the production build serves it -------- */
  section("Social card (v2, square-safe) — fetched from the production build's og:image");
  await withPage(browser, { width: 1200, height: 800, dpr: 1 }, async (page) => {
    await open(page, `${BASE}/`, 200);
    const src = await page.locator('meta[property="og:image"]').getAttribute("content");
    const res = await page.request.get(`${BASE}${new URL(src).pathname}`);
    if (!res.ok()) throw new Error(`og:image ${src} → ${res.status()}`);
    const card = Buffer.from(await res.body());
    const save = async (img, name, note) => {
      await img.png().toFile(path.join(OUT, `${name}.png`));
      shots.push({ name: `${name}.png`, note, group });
      console.log(`✓ ${name}.png`);
    };
    await save(sharp(card), "social-card", `The served card (${new URL(src).pathname}), 1200×630, text in the app's Inter`);
    await save(sharp(card).resize(552, 289), "social-card-feed-552", "1.91:1 card at a typical feed width (552×289): name and role readable");
    await save(sharp(card).resize(300, 157), "social-card-small-300", "1.91:1 card at a small preview width (300×157)");
    await save(
      sharp(card).extract({ left: 285, top: 0, width: 630, height: 630 }),
      "social-card-square-crop",
      "Centre 630×630 square, native size (as apps that crop thumbnails square): the whole name and role stay inside",
    );
  });
} finally {
  await browser.close();
}

const groups = [...new Set(shots.map((s) => s.group))];
const index = [
  "# Screenshots — v2 (The Control Room)",
  "",
  `Captured ${new Date().toISOString()} from production (${BASE}) and the test-only fixture builds (${Object.values(FIX).join(", ")}). Files named **fixture-…** show TEST-ONLY sample data (names say “Fixture”, media is a synthetic test pattern) — they demonstrate populated states and are not products. Viewport captures unless the name says fullpage; under 768px at 2× density. v1 screenshots are archived in \`v1/\`.`,
  "",
  ...groups.flatMap((g) => [
    `## ${g}`,
    "",
    "| File | What it shows |",
    "|---|---|",
    ...shots.filter((s) => s.group === g).map((s) => `| ${s.name} | ${s.note.replaceAll("|", "\\|")} |`),
    "",
  ]),
];
await fs.writeFile(path.join(OUT, "INDEX.md"), index.join("\n"));
console.log(`\n${shots.length} files → ${path.relative(root, OUT)}`);
