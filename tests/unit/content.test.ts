import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BOOKING_URL, person } from "@/content/site";
import { projects, videoEntry } from "@/content/projects";
import { roles } from "@/content/experience";
import { PH_MOBILE, privateMarkers } from "../private";

const PUBLIC = path.resolve(__dirname, "../../public");

describe("booking destination", () => {
  it("is stored once, exactly", () => {
    expect(BOOKING_URL).toBe("https://calendar.app.google/xxRcKQMLkMdGdUnH9");
    const src = path.resolve(__dirname, "../../src");
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(tsx?|json|css)$/.test(e.name) && fs.readFileSync(p, "utf8").includes("calendar.app.google")) hits.push(p);
      }
    };
    walk(src);
    expect(hits.map((h) => path.basename(h))).toEqual(["site.ts"]);
  });
});

describe("content manifest", () => {
  it("lists document processing, enterprise search and inventory first", () => {
    expect(projects.filter((p) => p.featured).map((p) => p.slug)).toEqual([
      "document-processing",
      "enterprise-search",
      "inventory-operations",
    ]);
  });

  it("gives every project the fields a case study needs", () => {
    for (const p of projects) {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
      expect(p.problem.split(/(?<=[.!?])\s/).length, `${p.slug} problem is one sentence`).toBe(1);
      expect(p.contribution).toMatch(/^I /);
      expect(p.result.length).toBeGreaterThan(10);
      expect(p.stack.length).toBeGreaterThan(0);
      expect(p.verifiedResults.length).toBeGreaterThan(0);
      expect(Boolean(p.demo || p.walkthrough || videoEntry(p.slug)), `${p.slug} has a path to see it work`).toBe(true);
    }
  });

  it("every declared video file exists, and reconstructions are labelled as such", () => {
    for (const p of projects) {
      const v = videoEntry(p.slug);
      if (!v) continue;
      for (const f of [v.poster, v.full.mp4, v.preview?.mp4, v.preview?.webm, v.descriptions, v.chaptersVtt].filter(Boolean) as string[]) {
        expect(fs.existsSync(path.join(PUBLIC, f)), f).toBe(true);
      }
      expect(v.kind).toBe("reconstruction"); // no original footage exists yet
      expect(v.note).toMatch(/not production footage/);
      expect(v.chapters[0].start).toBe(0);
      expect(v.preview!.durationSec).toBeGreaterThanOrEqual(6);
      expect(v.preview!.durationSec).toBeLessThanOrEqual(10);
    }
  });
});

describe("evidence boundaries", () => {
  // Reference products named in the private project document. None of them
  // may appear in public copy: they are not employers or clients.
  const REFERENCE_BRANDS = [
    "Lindy", "Hebbia", "Activepieces", "Reducto", "Retell", "Attio", "Katana", "Shopify", "Sharetribe",
    "Mercury", "One Medical", "Zillow", "Sana", "Teamtailor", "Linear", "Hex", "Onfleet", "Mews", "Tinode",
    "Intercom", "Better Stack", "Writesonic",
  ];
  const publicText = JSON.stringify({ projects, roles, person });

  for (const brand of REFERENCE_BRANDS) {
    it(`does not mention ${brand}`, () => {
      expect(publicText).not.toMatch(new RegExp(`\\b${brand}\\b`));
    });
  }

  it("keeps the four Azumo metrics distinct (each appears once in the project manifest)", () => {
    const text = JSON.stringify(projects);
    for (const metric of ["120,000+", "500,000+", "1,800+", "35,000+"]) {
      const results = projects.filter((p) => p.result.includes(metric));
      expect(results.length, metric).toBe(1);
      expect(text.includes(metric)).toBe(true);
    }
  });

  it("never publishes the phone number", () => {
    const content = JSON.stringify({ projects, roles, person });
    expect(content).not.toMatch(PH_MOBILE);
    for (const marker of privateMarkers()) expect(content).not.toContain(marker);
  });
});
