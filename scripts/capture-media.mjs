#!/usr/bin/env node
/**
 * Records the interactive reconstructions as silent, captioned videos.
 *
 *   npm run build
 *   npm run start            (in another terminal)
 *   npm run media            (BASE_URL defaults to http://localhost:3000)
 *
 * For every reconstruction it writes to public/media/<slug>/:
 *   full.mp4 (H.264, 1920×1080, faststart), preview.mp4 + preview.webm (8 s,
 *   960 px, silent), poster.jpg + poster.webp, descriptions.vtt, chapters.vtt
 * and updates src/content/media.json. Entries of kind "recording" (real
 * footage added by hand) are never modified.
 *
 * Each frame carries a visible "Reconstruction · Sample data" banner; these
 * are recordings of the local demos with fictional data, not production
 * footage. Frames come from Chrome's screencast (real paints, real timing).
 */
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";
import { waitForServer } from "./lib/wait-for-server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const ONLY = process.argv.slice(2); // optional: slugs to record
const VIEW = { width: 1440, height: 810 };
const DPR = 4 / 3; // → 1920 × 1080 frames
const RECORDED_ON = new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------------------ */
/* Capture styling: isolate the demo, add banner, caption bar and pointer.  */
/* ------------------------------------------------------------------------ */
const CAPTURE_CSS = `
html[data-capture] { scroll-behavior: auto; }
html[data-capture] body { padding-top: 56px; }
html[data-capture] body > header,
html[data-capture] footer,
html[data-capture] nav[aria-label="Chapters"],
html[data-capture] .skip-link { display: none !important; }
html[data-capture] main > :not([data-capture-target]) { display: none !important; }
html[data-capture] [data-capture-target] { padding-top: 22px !important; padding-bottom: 260px !important; border-top: 0 !important; }
html[data-capture] [data-demo] { border-top: 0 !important; }
html[data-capture] [data-demo="invoice"] [data-part="intro"] { display: none !important; }
html[data-capture] [data-demo="invoice"] [data-part="paper"] { grid-column: 1 / span 5 !important; }
html[data-capture] [data-demo="invoice"] [data-part="controls"] { grid-column: 7 / span 6 !important; }
html[data-capture] [data-demo="invoice"] article[aria-label^="Sample invoice"] { aspect-ratio: auto !important; }
#cap-banner { position: fixed; z-index: 2147483000; top: 0; left: 0; right: 0; height: 56px; display: flex; align-items: center; gap: 16px; padding: 0 32px;
  background: #171815; color: #f5f2e9; font-family: var(--font-sans); font-size: 17px; font-weight: 650; letter-spacing: -0.01em; }
#cap-banner .tag { background: #c83b20; color: #fff; font: 700 13px/1 ui-monospace, Consolas, monospace; letter-spacing: .08em; text-transform: uppercase; padding: 7px 9px; }
#cap-banner .note { margin-left: auto; font: 600 12px/1 ui-monospace, Consolas, monospace; letter-spacing: .04em; color: #c6c5bb; }
#cap-caption { position: fixed; z-index: 2147483001; left: 50%; bottom: 26px; transform: translateX(-50%); max-width: 78%;
  display: flex; align-items: center; gap: 12px; padding: 14px 20px; background: #171815; color: #f5f2e9;
  font-family: var(--font-sans); font-size: 20px; line-height: 1.3; font-weight: 650; box-shadow: 0 10px 30px rgba(0,0,0,.25); }
#cap-caption .n { font: 700 13px/1 ui-monospace, Consolas, monospace; color: #171815; background: #f5f2e9; padding: 6px 8px; }
#cap-cursor { position: fixed; z-index: 2147483002; left: 0; top: 0; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%;
  border: 2.5px solid #171815; background: rgba(200, 59, 32, .28); box-shadow: 0 0 0 2px rgba(255,252,245,.9);
  transform: translate(720px, 500px); opacity: 0; transition: transform 620ms cubic-bezier(.22,1,.36,1), background-color 120ms, opacity 180ms; pointer-events: none; }
#cap-cursor.down { background: rgba(200, 59, 32, .85); }
`;

async function prepare(page, { title, demoSelector }) {
  await page.addStyleTag({ content: CAPTURE_CSS });
  await page.evaluate(
    ({ title, demoSelector }) => {
      const html = document.documentElement;
      html.setAttribute("data-capture", "");
      const demo = document.querySelector(demoSelector);
      let node = demo;
      while (node && node.parentElement && node.parentElement.tagName !== "MAIN") node = node.parentElement;
      node?.setAttribute("data-capture-target", "");
      const banner = document.createElement("div");
      banner.id = "cap-banner";
      banner.innerHTML = `<span class="tag">Reconstruction · Sample data</span><span>${title}</span><span class="note">Recorded from the interactive demo · not production footage</span>`;
      document.body.appendChild(banner);
      const caption = document.createElement("div");
      caption.id = "cap-caption";
      caption.style.display = "none";
      document.body.appendChild(caption);
      const cursor = document.createElement("div");
      cursor.id = "cap-cursor";
      document.body.appendChild(cursor);
      window.scrollTo(0, 0);
    },
    { title, demoSelector },
  );
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
}

const pause = (page, ms) => page.waitForTimeout(ms);

async function setCaption(page, n, text) {
  await page.evaluate(
    ({ n, text }) => {
      const el = document.getElementById("cap-caption");
      el.innerHTML = `<span class="n">${n}</span><span>${text}</span>`;
      el.style.display = "flex";
    },
    { n, text },
  );
}

async function pointAt(page, locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Element not visible for pointer");
  await page.evaluate(
    ({ x, y }) => {
      const el = document.getElementById("cap-cursor");
      // Hidden until first needed, so it never sits over the evidence; it
      // fades in a short way from its first target and glides from there on.
      if (el.dataset.shown !== "1") {
        el.style.transition = "none";
        el.style.transform = `translate(${x + 90}px, ${y + 56}px)`;
        void el.offsetWidth;
        el.style.transition = "";
        el.dataset.shown = "1";
        el.style.opacity = "1";
      }
      el.style.transform = `translate(${x}px, ${y}px)`;
    },
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
  );
  await page.waitForTimeout(700);
}

/** Fade the pointer out once the control it pressed has gone away. */
async function rest(page) {
  await page.evaluate(() => {
    const el = document.getElementById("cap-cursor");
    el.style.opacity = "0";
    el.dataset.shown = "0";
  });
}

async function press(page, locator) {
  await pointAt(page, locator);
  await page.evaluate(() => document.getElementById("cap-cursor").classList.add("down"));
  await locator.click();
  await page.waitForTimeout(140);
  await page.evaluate(() => document.getElementById("cap-cursor").classList.remove("down"));
}

async function glideTo(page, y, ms = 1100) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "smooth" }), y);
  await page.waitForTimeout(ms);
}

/* ------------------------------------------------------------------------ */
/* The three reconstructions                                                 */
/* ------------------------------------------------------------------------ */
const SPECS = [
  {
    slug: "document-processing",
    url: "/work/document-processing",
    demoSelector: '[data-demo="invoice"]',
    title: "What if the invoice is wrong?",
    videoTitle: "Invoice exception: break it, inspect it, fix it",
    previewChapter: 1,
    posterAt: { chapter: 1, offset: 4.6 },
    steps: [
      {
        chapter: "Clean run",
        summary: "The clean sheet passes: the lines add up to ₱4,500 and the ID has not been seen.",
        caption: "Run validation on the clean sheet",
        describe:
          "The sample invoice lists 3 × ₱1,200 and 2 × ₱450 with a printed total of ₱4,500. Run validation recomputes the lines (₱4,500), checks the invoice ID against the processed register, and reports “Ready to approve”.",
        run: async (page) => {
          const d = page.locator('[data-demo="invoice"]');
          await pause(page, 1400);
          await press(page, d.locator('[data-action="run"]'));
          await pause(page, 2600);
        },
      },
      {
        chapter: "Break the total",
        summary: "The printed total becomes ₱4,950; the check finds a ₱450 difference and pauses for review.",
        caption: "Change the printed total to ₱4,950 and run again",
        describe:
          "The printed total is switched to ₱4,950. On the next run the total check fails: printed ₱4,950, expected ₱4,500, difference ₱450. The printed total on the sheet gets a red border and a “Needs review” label, and the invoice is paused for review.",
        run: async (page) => {
          const d = page.locator('[data-demo="invoice"]');
          await press(page, d.locator("fieldset").filter({ hasText: "Printed total" }).locator("label").filter({ hasText: "₱4,950" }));
          await pause(page, 1000);
          await press(page, d.locator('[data-action="run"]'));
          await pause(page, 3400);
        },
      },
      {
        chapter: "Inspect the hold",
        summary: "The engineering view traces the printed total through the total rule to the review step.",
        caption: "Show the engineering: source field → rule → next step",
        describe:
          "Show the engineering opens a diagram synchronized with the event history. The failed total check is selected: source field “Printed total”, rule “Total matches”, next step “Review”. The panel also says which parts are sample data and which checks actually run.",
        run: async (page) => {
          const d = page.locator('[data-demo="invoice"]');
          await press(page, d.locator('[data-action="engineering"]'));
          await pause(page, 500);
          await rest(page);
          const top = await page.evaluate(() => {
            const el = document.querySelector('[data-part="engineering"]');
            return el.getBoundingClientRect().top + window.scrollY - 80;
          });
          await glideTo(page, top);
          await pause(page, 3600);
          await glideTo(page, 0);
          await pause(page, 500);
        },
      },
      {
        chapter: "Correct and rerun",
        summary: "A reviewer enters ₱4,500 and the same checks run again and pass.",
        caption: "Correct the value as a reviewer, then rerun",
        describe:
          "In the reviewer correction field the total is corrected to 4,500 and the same checks run again. Both pass and the invoice is ready to approve.",
        run: async (page) => {
          const d = page.locator('[data-demo="invoice"]');
          const input = d.locator('input[inputmode="numeric"]');
          await press(page, input);
          await page.keyboard.type("4500", { delay: 140 });
          await pause(page, 500);
          await press(page, d.locator('[data-action="apply-correction"]'));
          await pause(page, 3000);
        },
      },
      {
        chapter: "Duplicate ID",
        summary: "Reusing INV-0417 is held even though the totals match; the reviewer rejects it.",
        caption: "Reuse an invoice ID that was already processed",
        describe:
          "The invoice ID is switched to INV-0417, which the sample register lists as processed on 12 Nov 2026. Although the totals match, the duplicate check puts the invoice on hold. The reviewer rejects it, so nothing is paid twice.",
        run: async (page) => {
          const d = page.locator('[data-demo="invoice"]');
          await press(page, d.locator("fieldset").filter({ hasText: "Invoice ID" }).locator("label").filter({ hasText: "INV-0417" }));
          await pause(page, 900);
          await press(page, d.locator('[data-action="run"]'));
          await pause(page, 2800);
          await press(page, d.locator('[data-action="reject"]'));
          await pause(page, 500);
          await rest(page);
          await pause(page, 2500);
        },
      },
    ],
  },
  {
    slug: "enterprise-search",
    url: "/work/enterprise-search",
    demoSelector: '[data-demo="search"]',
    title: "Ask the sample handbook",
    videoTitle: "Retrieval with an evidence gate",
    previewChapter: 1,
    posterAt: { chapter: 2, offset: 2.2 },
    steps: [
      {
        chapter: "Answer with evidence",
        summary: "The expense question is answered from Expense policy §2.1, matching words highlighted.",
        caption: "A question the handbook can answer",
        describe:
          "The first sample question asks how many days are allowed to submit an expense claim. The ranker picks Expense policy §2.1 and shows the quoted passage with the matching words highlighted.",
        run: async (page) => {
          await pause(page, 3600);
        },
      },
      {
        chapter: "Another question",
        summary: "“Who approves a new supplier?” is answered from Supplier onboarding §2.",
        caption: "Who approves a new supplier?",
        describe:
          "For “Who approves a new supplier?” the answer comes from Supplier onboarding §2: Finance approves a new supplier only after procurement verifies the bank details by phone.",
        run: async (page) => {
          await press(page, page.locator('label:has(input[data-question="q-supplier"])'));
          await pause(page, 3200);
        },
      },
      {
        chapter: "Not enough evidence",
        summary: "A budget question matches 1 of 5 terms: the gate refuses and shows the closest passage.",
        caption: "A question the corpus cannot answer",
        describe:
          "Asked for the travel budget of a 2027 leadership offsite, the closest passage covers one of five question terms. The gate refuses to answer, shows that closest passage and explains why it fell short.",
        run: async (page) => {
          await press(page, page.locator('label:has(input[data-question="q-budget"])'));
          await pause(page, 4000);
        },
      },
      {
        chapter: "Ask your own",
        summary: "A typed question about forklift cards finds Warehouse safety §1.",
        caption: "Type a question of your own",
        describe: "A typed question, “How often are forklift cards renewed?”, finds Warehouse safety §1: cards are renewed every two years.",
        run: async (page) => {
          const d = page.locator('[data-demo="search"]');
          await press(page, d.locator("form input"));
          await page.keyboard.type("How often are forklift cards renewed?", { delay: 45 });
          await pause(page, 400);
          await press(page, d.locator('form button[type="submit"]'));
          await pause(page, 3000);
        },
      },
      {
        chapter: "Inspect the ranking",
        summary: "The ranking table shows the query terms, both thresholds, scores and term coverage.",
        caption: "Inspect the scores behind the answer",
        describe:
          "Inspect the ranking lists the stemmed query terms, the two thresholds and the top passages with their scores and term coverage.",
        run: async (page) => {
          const d = page.locator('[data-demo="search"]');
          await press(page, d.locator('[data-part="inspect"] summary'));
          await pause(page, 400);
          const top = await page.evaluate(() => {
            const el = document.querySelector('[data-part="inspect"]');
            return el.getBoundingClientRect().top + window.scrollY - 140;
          });
          await rest(page);
          await glideTo(page, top);
          await pause(page, 3600);
        },
      },
    ],
  },
  {
    slug: "inventory-operations",
    url: "/work/inventory-operations",
    demoSelector: '[data-demo="inventory"]',
    title: "The same receipt, twice",
    videoTitle: "A duplicate goods receipt that does not double the stock",
    previewChapter: 1,
    posterAt: { chapter: 2, offset: 2.4 },
    steps: [
      {
        chapter: "Opening balance",
        summary: "The sample ledger starts with 40 reams on hand.",
        caption: "40 reams on hand",
        describe: "The sample ledger opens with 40 reams of archival paper on hand.",
        run: async (page) => {
          await pause(page, 2200);
        },
      },
      {
        chapter: "First delivery",
        summary: "Receipt GRN-2207 (+24) is applied: 64 on hand.",
        caption: "Deliver goods receipt GRN-2207 (+24)",
        describe: "Goods receipt GRN-2207 for 24 reams is delivered. Stock rises from 40 to 64 and the ledger records the receipt.",
        run: async (page) => {
          await press(page, page.locator('[data-demo="inventory"] [data-action="deliver"]'));
          await pause(page, 2600);
        },
      },
      {
        chapter: "The same receipt again",
        summary: "GRN-2207 arrives again and is ignored: stock stays at 64, where a naive counter shows 88.",
        caption: "The same receipt arrives again",
        describe:
          "GRN-2207 is delivered a second time. The ledger recognises its key, records “Ignored duplicate” and leaves stock at 64. A counter without receipt keys would now read 88.",
        run: async (page) => {
          await press(page, page.locator('[data-demo="inventory"] [data-action="deliver"]'));
          await pause(page, 3400);
        },
      },
      {
        chapter: "Two at once",
        summary: "After a reset, two simultaneous deliveries of GRN-2207 are applied once.",
        caption: "Reset, then two deliveries at the same moment",
        describe:
          "After a reset, two deliveries of GRN-2207 arrive together. They are serialised on the receipt key: one is applied (64), the other is ignored.",
        run: async (page) => {
          await press(page, page.locator('[data-demo="inventory"] [data-action="reset"]'));
          await pause(page, 900);
          await press(page, page.locator('[data-demo="inventory"] [data-action="deliver-twice"]'));
          await pause(page, 3300);
        },
      },
      {
        chapter: "A different receipt",
        summary: "GRN-2208 (+10) has a new key, so stock rises to 74.",
        caption: "A different receipt still counts",
        describe: "GRN-2208 for 10 reams has a new key, so it is applied: 74 on hand.",
        run: async (page) => {
          await press(page, page.locator('[data-demo="inventory"] [data-action="deliver-other"]'));
          await pause(page, 2900);
        },
      },
    ],
  },
];

/* ------------------------------------------------------------------------ */
/* Recording and encoding                                                    */
/* ------------------------------------------------------------------------ */
function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("close", (code) => (code === 0 ? resolve(err) : reject(new Error(`${path.basename(cmd)} exited ${code}\n${err.slice(-2000)}`))));
  });
}

async function probeDuration(file) {
  const out = await new Promise((resolve) => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-i", file], { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("close", () => resolve(err));
  });
  const m = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(out);
  if (!m) throw new Error(`Could not read duration of ${file}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

const vttTime = (s) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = String(Math.floor(ms / 3_600_000)).padStart(2, "0");
  const m = String(Math.floor((ms % 3_600_000) / 60_000)).padStart(2, "0");
  const sec = String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0");
  return `${h}:${m}:${sec}.${String(ms % 1000).padStart(3, "0")}`;
};

async function recordSpec(browser, spec) {
  const context = await browser.newContext({
    viewport: VIEW,
    deviceScaleFactor: DPR,
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  await page.goto(`${BASE}${spec.url}`, { waitUntil: "networkidle" });
  await prepare(page, spec);

  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
    frames.push({ data, t: metadata.timestamp });
    try {
      await cdp.send("Page.screencastFrameAck", { sessionId });
    } catch {
      /* session closing */
    }
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  await page.waitForTimeout(300);

  const marks = [];
  for (const [i, step] of spec.steps.entries()) {
    marks.push({ t: Date.now() / 1000, step });
    await setCaption(page, i + 1, step.caption);
    await step.run(page);
  }
  const tEnd = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await context.close();
  if (frames.length < 10) throw new Error(`Only ${frames.length} frames captured for ${spec.slug}`);
  return { frames, marks, tEnd };
}

async function encode(spec, { frames, marks, tEnd }) {
  const outDir = path.join(root, "public", "media", spec.slug);
  await fs.mkdir(outDir, { recursive: true });
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), `capture-${spec.slug}-`));
  const t0 = frames[0].t;

  // Frames → concat list with real durations.
  let list = "";
  let lastFile = "";
  for (const [i, f] of frames.entries()) {
    const file = path.join(tmp, `f${String(i).padStart(5, "0")}.jpg`).replaceAll("\\", "/");
    await fs.writeFile(file, Buffer.from(f.data, "base64"));
    const next = i < frames.length - 1 ? frames[i + 1].t : tEnd;
    list += `file '${file}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`;
    lastFile = file;
  }
  list += `file '${lastFile}'\n`;
  const listFile = path.join(tmp, "frames.txt");
  await fs.writeFile(listFile, list);

  const full = path.join(outDir, "full.mp4");
  await run(ffmpegPath, [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", listFile,
    "-vf", "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p",
    "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-profile:v", "high",
    "-movflags", "+faststart", "-an", full,
  ]);
  const duration = await probeDuration(full);

  const chapters = marks.map((m, i) => ({
    start: Math.max(0, Math.round((m.t - t0) * 10) / 10),
    title: m.step.chapter,
    caption: `${i + 1} · ${m.step.caption}`,
    describe: m.step.describe,
  }));
  chapters[0].start = 0;

  // 8-second silent preview starting at the chosen chapter.
  const pStart = Math.min(chapters[spec.previewChapter].start, Math.max(0, duration - 8));
  const previewMp4 = path.join(outDir, "preview.mp4");
  const previewWebm = path.join(outDir, "preview.webm");
  await run(ffmpegPath, ["-y", "-hide_banner", "-loglevel", "error", "-ss", String(pStart), "-t", "8", "-i", full,
    "-vf", "scale=960:-2:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-movflags", "+faststart", "-an", previewMp4]);
  await run(ffmpegPath, ["-y", "-hide_banner", "-loglevel", "error", "-ss", String(pStart), "-t", "8", "-i", full,
    "-vf", "scale=960:-2:flags=lanczos", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "38", "-row-mt", "1", "-deadline", "good", "-cpu-used", "4", "-an", previewWebm]);
  const previewDuration = await probeDuration(previewMp4);

  // Poster from a representative moment.
  const posterT = Math.min(duration - 0.2, chapters[spec.posterAt.chapter].start + spec.posterAt.offset);
  const posterPng = path.join(tmp, "poster.png");
  await run(ffmpegPath, ["-y", "-hide_banner", "-loglevel", "error", "-ss", String(posterT), "-i", full, "-frames:v", "1", posterPng]);
  await sharp(posterPng).resize(1280, 720).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(outDir, "poster.jpg"));
  await sharp(posterPng).resize(1280, 720).webp({ quality: 78 }).toFile(path.join(outDir, "poster.webp"));

  // Text tracks: step descriptions (no audio, so no speech captions) and chapters.
  let desc = "WEBVTT\n\n";
  let chap = "WEBVTT\n\n";
  chapters.forEach((c, i) => {
    const end = i < chapters.length - 1 ? chapters[i + 1].start : duration;
    desc += `${i + 1}\n${vttTime(c.start)} --> ${vttTime(end)}\n${c.caption}. ${c.describe}\n\n`;
    chap += `${i + 1}\n${vttTime(c.start)} --> ${vttTime(end)}\n${c.title}\n\n`;
  });
  await fs.writeFile(path.join(outDir, "descriptions.vtt"), desc);
  await fs.writeFile(path.join(outDir, "chapters.vtt"), chap);

  await fs.rm(tmp, { recursive: true, force: true });
  const rel = (f) => `/media/${spec.slug}/${f}`;
  return {
    kind: "reconstruction",
    title: spec.videoTitle,
    poster: rel("poster.jpg"),
    posterWebp: rel("poster.webp"),
    preview: { mp4: rel("preview.mp4"), webm: rel("preview.webm"), durationSec: Math.round(previewDuration * 10) / 10 },
    full: { mp4: rel("full.mp4") },
    durationSec: Math.round(duration * 10) / 10,
    width: 1920,
    height: 1080,
    descriptions: rel("descriptions.vtt"),
    chaptersVtt: rel("chapters.vtt"),
    chapters: chapters.map(({ start, title }, i) => ({ start, title, summary: spec.steps[i].summary })),
    transcript: [
      `Silent screen recording of the interactive reconstruction on this site, made on ${RECORDED_ON} with sample data. Every frame is labelled “Reconstruction · Sample data”.`,
      ...chapters.map((c) => `${formatTime(c.start)} — ${c.title}. ${c.describe}`),
    ],
    note: "Recorded from the interactive demo on this site with fictional data; not production footage.",
  };
}

const formatTime = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/* ------------------------------------------------------------------------ */
await waitForServer(`${BASE}/`);
const manifestPath = path.join(root, "src", "content", "media.json");
const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8").catch(() => "{}"));
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--force-color-profile=srgb", "--hide-scrollbars"] });
try {
  for (const spec of SPECS) {
    if (ONLY.length && !ONLY.includes(spec.slug)) continue;
    if (manifest[spec.slug]?.kind === "recording") {
      console.log(`↷ ${spec.slug}: real recording present, skipped`);
      continue;
    }
    const t = Date.now();
    const captured = await recordSpec(browser, spec);
    const entry = await encode(spec, captured);
    manifest[spec.slug] = entry;
    const size = (await fs.stat(path.join(root, "public", entry.full.mp4))).size;
    console.log(
      `✓ ${spec.slug}: ${captured.frames.length} frames → ${entry.durationSec}s, ${(size / 1024 / 1024).toFixed(2)} MB (${((Date.now() - t) / 1000).toFixed(0)}s)`,
    );
  }
} finally {
  await browser.close();
}
await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Updated ${path.relative(root, manifestPath)}`);
