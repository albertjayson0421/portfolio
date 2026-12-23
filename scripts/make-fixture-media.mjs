#!/usr/bin/env node
/**
 * TEST ONLY. Generates synthetic media for the fixture products into
 * tests/fixtures/media/<slug>/ (git-ignored). Test patterns labelled "test
 * pattern — not a product"; never written to public/, never shipped. The e2e
 * tests and the screenshot script serve these files by intercepting
 * /fixtures/media/* requests.
 *
 *   node scripts/make-fixture-media.mjs
 */
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "tests", "fixtures", "media");
const { MEDIA, BROKEN_FILES } = await import(new URL("../tests/fixtures/products/catalog.ts", import.meta.url).href);

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(err.slice(-1500)))));
  });
}

function slate(w, h, slug, n) {
  const label = slug.replace(/^fixture-/, "").toUpperCase();
  const hue = (n * 37) % 360;
  const big = Math.round(Math.min(w, h) / 11);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue},28%,30%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},24%,18%)"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    ${Array.from({ length: 7 }, (_, i) => `<rect x="${(w / 7) * i}" y="${h * 0.78}" width="${w / 7}" height="${h * 0.22}" fill="hsl(${(hue + i * 51) % 360},45%,52%)"/>`).join("")}
    <text x="50%" y="40%" text-anchor="middle" font-family="Consolas, monospace" font-size="${big}" fill="#f5f2e9">FIXTURE · ${label}</text>
    <text x="50%" y="${40 + 12}%" text-anchor="middle" font-family="Consolas, monospace" font-size="${Math.round(big / 3)}" fill="#e2ded2">test pattern — not a product · ${slug}</text>
  </svg>`);
}

await fs.mkdir(OUT, { recursive: true });
const broken = new Set(BROKEN_FILES);
let n = 0;
for (const [slug, m] of Object.entries(MEDIA)) {
  n++;
  const dir = path.join(OUT, slug);
  await fs.mkdir(dir, { recursive: true });
  const want = (file) => !broken.has(`${slug}/${file}`);
  const hue = (n * 37) % 360;
  if (m.poster && want("poster.jpg")) await sharp(slate(1920, 1080, slug, n)).jpeg({ quality: 80 }).toFile(path.join(dir, "poster.jpg"));
  if (m.poster?.webp && want("poster.webp")) await sharp(slate(1920, 1080, slug, n)).webp({ quality: 70 }).toFile(path.join(dir, "poster.webp"));
  if (m.mobilePoster && want("mobile-poster.jpg")) await sharp(slate(390, 844, slug, n)).jpeg({ quality: 80 }).toFile(path.join(dir, "mobile-poster.jpg"));
  const pattern = (w, h, sec) => ["-f", "lavfi", "-i", `testsrc2=size=${w}x${h}:rate=24:duration=${sec},hue=h=${hue}`];
  if (m.loop) {
    await run([...pattern(640, 360, 7), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "34", "-movflags", "+faststart", path.join(dir, "loop.mp4")]);
    if (m.loop.webm) await run([...pattern(640, 360, 7), "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "45", "-row-mt", "1", path.join(dir, "loop.webm")]);
  }
  if (m.tour) await run([...pattern(1280, 720, 8), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "34", "-movflags", "+faststart", path.join(dir, "tour.mp4")]);
  if (m.mobileTour) await run([...pattern(390, 844, 6), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "34", "-movflags", "+faststart", path.join(dir, "mobile.mp4")]);
  console.log(`✓ ${slug}`);
}
console.log(`Fixture media → ${path.relative(root, OUT)}`);
