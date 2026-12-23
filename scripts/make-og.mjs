#!/usr/bin/env node
/**
 * Renders the 1200×630 social card and the 180×180 Apple touch icon.
 *
 *   node scripts/make-og.mjs        (npm run og)
 *
 * The card is Codex's square-safe v2 design (handoff/art/v2-social-square-safe.svg,
 * 21 Dec 2026), copied byte for byte to scripts/assets/. Its text is set in the
 * app's own self-hosted Inter (SIL OFL 1.1), never a fallback font: the script
 * stops if Inter's glyphs are not the ones drawn. The small labels use Consolas,
 * as the site's mono stack does on Windows.
 *
 * Before writing, it measures the ink of every line of text in the rendered
 * pixels and stops unless all of it sits inside the centre 630×630 square
 * (x 285–915), so a platform that crops the card to a square keeps the whole
 * name and role.
 *
 * The file name carries a hash of the image (public/og/v2-<hash>.jpg): any
 * change to the card changes its address, so no platform can show a cached
 * older card. Earlier cards are removed from public/og, and the address is
 * written to src/content/social-card.json for the metadata (src/content/social.ts).
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(root, "scripts", "assets", "social-v2-square-safe.svg");
const DESIGN = path.resolve(root, "..", "handoff", "art", "v2-social-square-safe.svg");
const OG_DIR = path.join(root, "public", "og");
const MANIFEST = path.join(root, "src", "content", "social-card.json");
const font = pathToFileURL(path.join(root, "src", "fonts", "InterVariable-latin.woff2")).href;

const WIDTH = 1200;
const HEIGHT = 630;
const SQUARE = { left: (WIDTH - HEIGHT) / 2, right: (WIDTH + HEIGHT) / 2 }; // x 285–915
const PAPER = [0xf5, 0xf2, 0xe9]; // the card's background, #f5f2e9

const svg = await fs.readFile(SOURCE, "utf8");
if (existsSync(DESIGN) && (await fs.readFile(DESIGN, "utf8")) !== svg) {
  console.warn("⚠ handoff/art/v2-social-square-safe.svg differs from scripts/assets/social-v2-square-safe.svg: copy the current design first.");
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url("${font}") format("woff2"); font-weight: 100 900; }
html, body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #f5f2e9; }
svg { display: block; }
</style></head><body>${svg.replace(/^<\?xml[^>]*>\s*/, "")}</body></html>`;

/** The ink bounds of a PNG: every pixel that differs from the card's paper. */
async function inkBox(png) {
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      const diff = Math.abs(data[i] - PAPER[0]) + Math.abs(data[i + 1] - PAPER[1]) + Math.abs(data[i + 2] - PAPER[2]);
      if (diff > 24) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return { left, right: right + 1, top, bottom: bottom + 1 };
}

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "og-"));
const file = path.join(tmp, "og.html");
await fs.writeFile(file, html);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--force-color-profile=srgb"] });
let png;
const lines = [];
try {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(file).href);
  // Inter must be the face that is drawn: loaded, and measurably not Arial.
  const fontCheck = await page.evaluate(async () => {
    await document.fonts.load('700 92px "Inter"');
    await document.fonts.ready;
    const loaded = [...document.fonts].some((f) => f.family.replace(/"/g, "") === "Inter" && f.status === "loaded");
    const svgEl = document.querySelector("svg");
    const width = (family) => {
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("font-family", family);
      t.setAttribute("font-size", "92");
      t.setAttribute("font-weight", "700");
      t.textContent = "Albert Arguelles";
      svgEl.appendChild(t);
      const w = t.getComputedTextLength();
      t.remove();
      return w;
    };
    return { loaded, inter: width("Inter, Arial, sans-serif"), arial: width("Arial, sans-serif") };
  });
  if (!fontCheck.loaded || Math.abs(fontCheck.inter - fontCheck.arial) < 1) {
    throw new Error(`Inter did not render (loaded: ${fontCheck.loaded}); refusing to draw the card in a fallback font.`);
  }
  await page.waitForTimeout(200);
  png = await page.screenshot({ type: "png" });

  // Each line of text on its own (everything else hidden), measured in pixels.
  const count = await page.locator("svg > text").count();
  for (let i = 0; i < count; i++) {
    const text = await page.evaluate((i) => {
      const target = document.querySelectorAll("svg > text")[i];
      for (const el of document.querySelectorAll("svg > *")) el.style.visibility = el === target ? "visible" : "hidden";
      return [...target.querySelectorAll("tspan")].map((t) => t.textContent).join(" ") || target.textContent;
    }, i);
    lines.push({ text: text.trim(), ...(await inkBox(await page.screenshot({ type: "png" }))) });
  }
} finally {
  await browser.close();
  await fs.rm(tmp, { recursive: true, force: true });
}

for (const l of lines) console.log(`  “${l.text}”: x ${l.left}–${l.right}, y ${l.top}–${l.bottom}`);
const outside = lines.filter((l) => l.left < SQUARE.left || l.right > SQUARE.right);
if (outside.length) {
  throw new Error(`Text outside the centre square (x ${SQUARE.left}–${SQUARE.right}), which a square crop would cut: ${outside.map((l) => `“${l.text}”`).join(", ")}`);
}
console.log(`✓ every line of text sits inside the centre square (x ${SQUARE.left}–${SQUARE.right}), drawn in Inter`);

// 4:4:4 keeps the vermilion point and the small labels crisp in a flat-colour card.
const jpeg = await sharp(png).jpeg({ quality: 90, chromaSubsampling: "4:4:4", mozjpeg: true }).toBuffer();
const meta = await sharp(jpeg).metadata();
if (meta.width !== WIDTH || meta.height !== HEIGHT) throw new Error(`Unexpected card size ${meta.width}×${meta.height}`);
const name = `v2-${createHash("sha256").update(jpeg).digest("hex").slice(0, 10)}.jpg`;
await fs.mkdir(OG_DIR, { recursive: true });
for (const old of await fs.readdir(OG_DIR)) {
  if (old !== name) {
    await fs.rm(path.join(OG_DIR, old));
    console.log(`  removed earlier card public/og/${old}`);
  }
}
await fs.writeFile(path.join(OG_DIR, name), jpeg);
const card = { url: `/og/${name}`, width: WIDTH, height: HEIGHT, type: "image/jpeg" };
await fs.writeFile(MANIFEST, `${JSON.stringify(card, null, 2)}\n`);
console.log(`✓ public/og/${name} (${WIDTH}×${HEIGHT}, ${(jpeg.length / 1024).toFixed(1)} KB) → src/content/social-card.json`);

const icon = await fs.readFile(path.join(root, "src", "app", "icon.svg"));
await sharp(icon, { density: 600 }).resize(180, 180).png().toFile(path.join(root, "src", "app", "apple-icon.png"));
console.log("✓ src/app/apple-icon.png (180×180)");
