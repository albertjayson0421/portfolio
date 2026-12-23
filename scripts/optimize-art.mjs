#!/usr/bin/env node
/**
 * Exports web renditions of the approved art masters.
 *
 *   node scripts/optimize-art.mjs
 *
 * Reads ../handoff/art/*.png (Codex's masters — never modified) and writes
 * AVIF, WebP and JPEG renditions to public/art/. Re-run after the masters change.
 */
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.resolve(root, "..", "handoff", "art");
const OUT = path.resolve(root, "public", "art");

/**
 * hero-crop: the mobile close crop (350 × 250 display box, 1.4:1). The region
 * keeps the paper's leading edge, the vermilion pin (x≈1194–1219, y≈656–720)
 * and all three plates; it was computed from the master, not eyeballed.
 */
const JOBS = [
  { name: "hero", file: "instrument-hero.png", widths: [960, 1440, 1774] },
  {
    name: "hero-crop",
    file: "instrument-hero.png",
    extract: { left: 560, top: 10, width: 1214, height: 867 },
    widths: [700, 1050],
  },
  { name: "document", file: "document.png", widths: [640, 960, 1280, 1672] },
  { name: "search", file: "search.png", widths: [640, 960, 1280, 1774] },
  { name: "inventory", file: "inventory.png", widths: [640, 960, 1280, 1672] },
];

await mkdir(OUT, { recursive: true });

const report = [];
for (const job of JOBS) {
  const input = path.join(SRC, job.file);
  const meta = await sharp(input).metadata();
  for (const width of job.widths) {
    let pipeline = sharp(input);
    if (job.extract) pipeline = pipeline.extract(job.extract);
    pipeline = pipeline.resize({ width, withoutEnlargement: true });
    const base = path.join(OUT, `${job.name}-${width}`);
    const outputs = [
      [`${base}.avif`, pipeline.clone().avif({ quality: 52, effort: 6 })],
      [`${base}.webp`, pipeline.clone().webp({ quality: 76, effort: 6 })],
      [`${base}.jpg`, pipeline.clone().jpeg({ quality: 78, mozjpeg: true, progressive: true })],
    ];
    for (const [file, p] of outputs) {
      const info = await p.toFile(file);
      const { size } = await stat(file);
      report.push({
        file: path.relative(root, file).replaceAll("\\", "/"),
        width: info.width,
        height: info.height,
        kb: Math.round(size / 102.4) / 10,
      });
    }
  }
  console.log(`✓ ${job.name} (master ${meta.width}×${meta.height})`);
}
console.table(report);
