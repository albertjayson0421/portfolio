import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { person } from "@/content/site";
import { SOCIAL_IMAGE } from "@/content/social";

const ROOT = path.resolve(__dirname, "../..");
const SOURCE = path.join(ROOT, "scripts", "assets", "social-v2-square-safe.svg");
const DESIGN = path.resolve(ROOT, "..", "handoff", "art", "v2-social-square-safe.svg");

describe("social card", () => {
  it("is the only card served, 1200×630, named by a hash of its bytes", async () => {
    expect(fs.readdirSync(path.join(ROOT, "public", "og"))).toEqual([path.basename(SOCIAL_IMAGE.url)]);
    const bytes = fs.readFileSync(path.join(ROOT, "public", SOCIAL_IMAGE.url));
    const { format, width, height } = await sharp(bytes).metadata();
    expect([format, width, height]).toEqual(["jpeg", SOCIAL_IMAGE.width, SOCIAL_IMAGE.height]);
    expect([SOCIAL_IMAGE.width, SOCIAL_IMAGE.height]).toEqual([1200, 630]);
    expect(SOCIAL_IMAGE.url).toBe(`/og/v2-${createHash("sha256").update(bytes).digest("hex").slice(0, 10)}.jpg`);
  });

  it("is drawn from Codex's square-safe design, with the exact name and role", () => {
    const svg = fs.readFileSync(SOURCE, "utf8");
    // The copy matches the design file byte for byte (when the handoff folder is present).
    if (fs.existsSync(DESIGN)) expect(svg).toBe(fs.readFileSync(DESIGN, "utf8"));
    const words = [...svg.matchAll(/<(?:text|tspan)\b[^>]*>([^<]+)</g)].map((m) => m[1].replace(/&amp;/g, "&")).join(" ");
    expect(words).toContain(person.displayName);
    expect(words).toContain(person.role);
    expect(SOCIAL_IMAGE.alt).toBe(`${person.displayName}, ${person.role}`);
  });
});
