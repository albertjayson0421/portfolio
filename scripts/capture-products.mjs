#!/usr/bin/env node
/**
 * Records approved products' live landing pages for the v2 wall
 * (handoff/ASSETS.md v2, "Production recording requirements").
 *
 *   npm run media:products                 every public product with a url
 *   npm run media:products -- slug-a slug-b
 *   node scripts/capture-products.mjs --url http://localhost:3000/resume --slug dry-run --out <dir> --no-manifest
 *                                          (pipeline check against any page)
 *
 * Reads src/content/products/records.ts (approved records only: permission
 * "public" and a url). For each product it checks the URL answers, then
 * records with Chrome's screencast and encodes with ffmpeg:
 *   poster.{jpg,webp,avif}      1920×1080, a frame of the landing page's top
 *   poster-960.{jpg,webp,avif}  960×540 rendition for the wall
 *   loop.{mp4,webm}             7 s, 640×360, silent — the wall monitor
 *   tour.mp4                    25–40 s, 1920×1080, silent — top to footer
 *   mobile-poster.{jpg,webp}    586×1268 (390×844 at 1.5×)
 *   mobile.mp4                  ≈20–30 s portrait
 * into public/media/products/<slug>/, and writes the dated manifest entry to
 * src/content/products/media.json (capture date, reachability date, sizes,
 * durations and a transcript built from the page's own headings).
 * Public pages only: no logins, no form input, cookie banners declined where
 * possible. Nothing is uploaded anywhere.
 */
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TODAY = new Date().toISOString().slice(0, 10);

/* ---- arguments ---------------------------------------------------------- */
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const flag = (name) => argv.includes(`--${name}`);
const positional = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--") && !["no-manifest"].includes(argv[i - 1].slice(2))));
const OUT_ROOT = path.resolve(opt("out") ?? path.join(root, "public", "media", "products"));
const WRITE_MANIFEST = !flag("no-manifest");
const MANIFEST = path.join(root, "src", "content", "products", "media.json");

let targets;
if (opt("url")) {
  targets = [{ slug: opt("slug") ?? "dry-run", name: opt("slug") ?? "dry-run", url: opt("url") }];
} else {
  const { PRODUCT_RECORDS } = await import(new URL("../src/content/products/records.ts", import.meta.url).href);
  targets = PRODUCT_RECORDS.filter((r) => r.permission === "public" && r.url && (!positional.length || positional.includes(r.slug)));
}
if (!targets.length) {
  console.log("No approved public products with a URL to record (src/content/products/records.ts).");
  process.exit(0);
}

/* ---- helpers ------------------------------------------------------------- */
function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}: ${err.slice(-1500)}`))));
  });
}

async function probeDuration(file) {
  const out = await new Promise((resolve) => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-i", file], { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("close", () => resolve(err));
  });
  const m = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(out);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

async function reachable(url) {
  try {
    const res = await fetch(url, { redirect: "follow", headers: { "user-agent": "portfolio-recorder" } });
    return res.status < 400;
  } catch {
    return false;
  }
}

/** Declines (or, failing that, closes) a cookie banner if one is in the way. */
async function quietBanners(page) {
  for (const pattern of [/reject|decline|necessary only|only necessary|deny/i, /accept|agree|got it|allow all|ok$/i]) {
    const button = page.getByRole("button", { name: pattern }).first();
    if (await button.isVisible().catch(() => false)) {
      await button.click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(500);
      return;
    }
  }
}

/** Headings in document order with their page offsets (for the transcript). */
const headingsOf = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("h1, h2, h3")]
      .map((h) => ({ text: (h.textContent ?? "").replace(/\s+/g, " ").trim(), y: h.getBoundingClientRect().top + window.scrollY }))
      .filter((h) => h.text.length > 1 && h.text.length < 120),
  );

/**
 * Screencasts one scroll-through: hold at the top, glide to the bottom
 * (capped), hold. Returns frames (JPEG + timestamps) and the transcript.
 */
async function record(browser, url, { width, height, dpr, mobile, seconds }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "no-preference",
    colorScheme: "light",
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(1200);
  await quietBanners(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);

  const heads = await headingsOf(page);
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  const travel = Math.max(0, Math.min(pageHeight - height, height * 7));
  const hold = 2.5;
  const glide = Math.max(4, seconds - hold * 2);

  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", async (f) => {
    frames.push({ data: f.data, t: f.metadata.timestamp });
    await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: Math.round(width * dpr), maxHeight: Math.round(height * dpr), everyNthFrame: 1 });
  const t0 = Date.now();
  await page.waitForTimeout(hold * 1000);
  const steps = Math.round(glide * 30);
  for (let i = 1; i <= steps; i++) {
    const p = i / steps;
    const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(travel * eased));
    await page.waitForTimeout(1000 / 30);
  }
  await page.waitForTimeout(hold * 1000);
  await cdp.send("Page.stopScreencast");
  const total = (Date.now() - t0) / 1000;
  await context.close();

  // Transcript: when each heading crosses the upper third of the screen.
  const lines = [`0:00 — The top of the page at ${new URL(url).hostname}.`];
  let last = -10;
  for (const h of heads) {
    if (h.y < height * 0.6 || h.y - height / 3 > travel) continue;
    const progress = Math.min(1, Math.max(0, (h.y - height / 3) / Math.max(travel, 1)));
    // Invert the ease approximately with a search.
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      const e = mid < 0.5 ? 2 * mid * mid : 1 - Math.pow(-2 * mid + 2, 2) / 2;
      if (e < progress) lo = mid;
      else hi = mid;
    }
    const at = hold + lo * glide;
    if (at - last < 2.5) continue;
    lines.push(`${clock(at)} — ${h.text}`);
    last = at;
  }
  if (travel > 0) lines.push(`${clock(hold + glide)} — The end of the page.`);
  return { frames, total, lines };
}

async function encodeFrames(frames, out, { w, h, fps = 24, crf = 28 }) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "rec-"));
  const start = frames[0].t;
  // Constant frame rate from real timestamps (duplicate frames where the page was still).
  const duration = frames[frames.length - 1].t - start;
  const count = Math.max(1, Math.round(duration * fps));
  let j = 0;
  for (let i = 0; i < count; i++) {
    const t = start + i / fps;
    while (j + 1 < frames.length && frames[j + 1].t <= t) j++;
    await fs.writeFile(path.join(dir, `f${String(i).padStart(6, "0")}.jpg`), Buffer.from(frames[j].data, "base64"));
  }
  await run(["-framerate", String(fps), "-i", path.join(dir, "f%06d.jpg"), "-vf", `scale=${w}:${h}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-movflags", "+faststart", "-an", out]);
  await fs.rm(dir, { recursive: true, force: true });
}

/* ---- main ---------------------------------------------------------------- */
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--force-color-profile=srgb", "--hide-scrollbars"] });
const manifest = WRITE_MANIFEST ? JSON.parse(await fs.readFile(MANIFEST, "utf8").catch(() => "{}")) : {};
try {
  for (const t of targets) {
    const ok = await reachable(t.url);
    if (!ok) {
      console.log(`✗ ${t.slug}: ${t.url} did not answer — nothing recorded, no live link`);
      continue;
    }
    const dir = path.join(OUT_ROOT, t.slug);
    await fs.mkdir(dir, { recursive: true });
    const pub = (f) => (WRITE_MANIFEST ? `/media/products/${t.slug}/${f}` : path.join(dir, f));

    // Desktop: 1440×810 CSS px at 4/3 → 1920×1080 frames.
    const d = await record(browser, t.url, { width: 1440, height: 810, dpr: 4 / 3, mobile: false, seconds: 30 });
    const tour = path.join(dir, "tour.mp4");
    await encodeFrames(d.frames, tour, { w: 1920, h: 1080 });
    const tourSec = await probeDuration(tour);
    await run(["-ss", "1.0", "-i", tour, "-frames:v", "1", "-q:v", "2", path.join(dir, "poster.jpg")]);
    await sharp(path.join(dir, "poster.jpg")).webp({ quality: 78 }).toFile(path.join(dir, "poster.webp"));
    await sharp(path.join(dir, "poster.jpg")).avif({ quality: 52 }).toFile(path.join(dir, "poster.avif"));
    // Half-size rendition for the wall's monitors (≈250–300px wide on screen).
    await sharp(path.join(dir, "poster.jpg")).resize({ width: 960 }).jpeg({ quality: 78, mozjpeg: true }).toFile(path.join(dir, "poster-960.jpg"));
    await sharp(path.join(dir, "poster.jpg")).resize({ width: 960 }).webp({ quality: 72 }).toFile(path.join(dir, "poster-960.webp"));
    await sharp(path.join(dir, "poster.jpg")).resize({ width: 960 }).avif({ quality: 48 }).toFile(path.join(dir, "poster-960.avif"));
    await run(["-i", tour, "-t", "7", "-vf", "scale=640:360:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-movflags", "+faststart", "-an", path.join(dir, "loop.mp4")]);
    await run(["-i", tour, "-t", "7", "-vf", "scale=640:360:flags=lanczos", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "40", "-row-mt", "1", "-an", path.join(dir, "loop.webm")]);

    // Phone: 390×844 CSS px at 2×.
    const m = await record(browser, t.url, { width: 390, height: 844, dpr: 2, mobile: true, seconds: 20 });
    const mobile = path.join(dir, "mobile.mp4");
    // 1.5× of 390×844 (still sharper than the ≤70svh player needs), even dimensions.
    await encodeFrames(m.frames, mobile, { w: 586, h: 1268, crf: 30 });
    const mobileSec = await probeDuration(mobile);
    await run(["-ss", "1.0", "-i", mobile, "-frames:v", "1", "-q:v", "2", path.join(dir, "mobile-poster.jpg")]);
    await sharp(path.join(dir, "mobile-poster.jpg")).webp({ quality: 78 }).toFile(path.join(dir, "mobile-poster.webp"));

    const sizes = {};
    for (const f of ["tour.mp4", "loop.mp4", "loop.webm", "mobile.mp4", "poster.avif"]) sizes[f] = Math.round((await fs.stat(path.join(dir, f))).size / 1024);
    if (WRITE_MANIFEST) {
      manifest[t.slug] = {
        capturedOn: TODAY,
        urlCheckedOn: TODAY,
        poster: {
          src: pub("poster.jpg"),
          webp: pub("poster.webp"),
          avif: pub("poster.avif"),
          width: 1920,
          height: 1080,
          small: { src: pub("poster-960.jpg"), webp: pub("poster-960.webp"), avif: pub("poster-960.avif"), width: 960, height: 540 },
        },
        loop: { mp4: pub("loop.mp4"), webm: pub("loop.webm"), width: 640, height: 360, durationSec: 7 },
        tour: { mp4: pub("tour.mp4"), width: 1920, height: 1080, durationSec: Math.round(tourSec * 10) / 10, transcript: d.lines },
        mobilePoster: { src: pub("mobile-poster.jpg"), webp: pub("mobile-poster.webp"), width: 586, height: 1268 },
        mobileTour: { mp4: pub("mobile.mp4"), width: 586, height: 1268, durationSec: Math.round(mobileSec * 10) / 10, transcript: m.lines },
      };
    }
    console.log(`✓ ${t.slug}: tour ${tourSec.toFixed(1)} s (${sizes["tour.mp4"]} KB), loop ${sizes["loop.mp4"]} KB / ${sizes["loop.webm"]} KB, phone ${mobileSec.toFixed(1)} s (${sizes["mobile.mp4"]} KB)`);
    console.log(`  transcript: ${d.lines.length} lines — ${d.lines.slice(0, 3).join(" | ")}`);
  }
} finally {
  await browser.close();
}
if (WRITE_MANIFEST) {
  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`Updated ${path.relative(root, MANIFEST)}`);
}
