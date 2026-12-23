import { describe, expect, it } from "vitest";
import {
  channelsOf,
  countLabel,
  filterProducts,
  matchLabel,
  nextSelection,
  printableUrl,
  proofLine,
  readFilter,
  sanitizeFilter,
  techCounts,
  techSummary,
  toId,
  toProducts,
  wallControls,
  writeFilter,
  yearSpan,
} from "@/content/products/logic";
import { PRODUCT_SOURCE as PRODUCTION } from "@/content/products/source";
import { PRODUCT_SOURCE as ONE } from "../fixtures/products/one";
import { PRODUCT_SOURCE as TWO } from "../fixtures/products/two";
import { PRODUCT_SOURCE as FEW } from "../fixtures/products/few";
import { PRODUCT_SOURCE as TEN } from "../fixtures/products/ten";

describe("the production product source", () => {
  it("publishes nothing until Albert confirms products (zero state)", () => {
    const products = toProducts(PRODUCTION);
    expect(products).toEqual([]);
    expect(proofLine(products)).toBeNull();
    expect(wallControls(products)).toMatchObject({ showChannels: false, showStackFinder: false });
  });

  it("never contains fixture data", () => {
    expect(JSON.stringify(PRODUCTION)).not.toMatch(/fixture|example\.(com|org|net)/i);
  });
});

describe("publication rules", () => {
  const ten = toProducts(TEN);

  it("renders exactly the approved entries, in curated order, numbered by channel", () => {
    expect(ten).toHaveLength(10);
    expect(ten.map((p) => p.channel)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(ten.some((p) => p.slug === "fixture-unpublishable")).toBe(false);
    expect(ten[0].slug).toBe("fixture-ledger");
  });

  it("strips everything but text from anonymous entries", () => {
    const a = ten.find((p) => p.slug === "fixture-assistant")!;
    expect(a.anonymous).toBe(true);
    expect(a.domain).toBeUndefined();
    expect(a.liveUrl).toBeUndefined();
    expect(a.media).toBeUndefined();
    expect(a.clientPermission).toBe(false);
    expect(a.technologies).toEqual(["Python", "RAG", "LLMs"]);
  });

  it("links a live site only after a reachability check", () => {
    expect(ten.find((p) => p.slug === "fixture-ledger")!.liveUrl).toBe("https://ledger.example.com/");
    const field = ten.find((p) => p.slug === "fixture-field")!;
    expect(field.domain).toBe("field.example.com");
    expect(field.liveUrl).toBeUndefined();
  });

  it("keeps missing optional facts missing", () => {
    const m = ten.find((p) => p.slug === "fixture-marketing")!;
    expect(m.years).toBeUndefined();
    expect(m.outcome).toBeUndefined();
    expect(m.media).toBeUndefined();
    const l = ten.find((p) => p.slug === "fixture-learning")!;
    expect(l.technologies).toEqual([]);
    expect(l.stack).toEqual({});
  });

  it("drops media files that do not exist when the source verifies them", () => {
    const [p] = toProducts({ ...ONE, verifyFiles: true }, (path) => !path.endsWith(".webm") && !path.includes("tour"));
    expect(p.media?.poster?.src).toBe("/fixtures/media/fixture-ledger/poster.jpg");
    expect(p.media?.loop?.webm).toBeUndefined();
    expect(p.media?.tour).toBeUndefined();
  });

  it("rejects duplicate slugs", () => {
    expect(() => toProducts({ ...ONE, records: [ONE.records[0], ONE.records[0]] })).toThrow(/Duplicate/);
  });
});

describe("channels and the stack finder", () => {
  it("one product: no filters, a singular proof line", () => {
    const one = toProducts(ONE);
    expect(wallControls(one)).toMatchObject({ showChannels: false, showStackFinder: false });
    expect(proofLine(one)).toBe("1 product · 1 category");
  });

  it("two products in two categories, both with a stack: both filters show", () => {
    const two = toProducts(TWO);
    expect(two.map((p) => p.slug)).toEqual(["fixture-ledger", "fixture-intake"]);
    expect(wallControls(two)).toMatchObject({ showChannels: true, showStackFinder: true });
    expect(proofLine(two)).toBe("2 products · 2 categories");
  });

  it("fewer than ten: categories shown, stack finder hidden (only one listed stack)", () => {
    const few = toProducts(FEW);
    const c = wallControls(few);
    expect(few).toHaveLength(4);
    expect(c.showChannels).toBe(true);
    expect(c.channels.map((x) => x.label)).toEqual(["Business systems", "Websites", "AI & automation"]);
    expect(c.showStackFinder).toBe(false);
  });

  it("ten: channels in curated order with counts; technologies most used first", () => {
    const ten = toProducts(TEN);
    expect(channelsOf(ten).map((c) => `${c.label}:${c.count}`)).toEqual([
      "Business systems:3",
      "AI & automation:2",
      "Websites:2",
      "Commerce:1",
      "SaaS platforms:2",
    ]);
    const c = wallControls(ten);
    expect(c.showStackFinder).toBe(true);
    expect(c.technologies[0]).toMatchObject({ label: "React", count: 6 });
  });

  it("filters by category AND technology; unknown stacks never match a technology", () => {
    const ten = toProducts(TEN);
    const slugs = (f: Parameters<typeof filterProducts>[1]) => filterProducts(ten, f).map((p) => p.slug);
    expect(slugs({ channel: "business-systems", tech: null })).toEqual(["fixture-ledger", "fixture-field", "fixture-inventory"]);
    expect(slugs({ channel: "business-systems", tech: "react" })).toEqual(["fixture-ledger", "fixture-field"]);
    expect(slugs({ channel: "saas-platforms", tech: "python" })).toEqual(["fixture-analytics"]);
    expect(slugs({ channel: "commerce", tech: "python" })).toEqual([]);
    expect(slugs({ channel: null, tech: "react" })).not.toContain("fixture-learning");
  });

  it("describes a technology across all products, labelled as such, with years only when every match has them", () => {
    const ten = toProducts(TEN);
    expect(techSummary(ten, "react")).toBe("Across all products with a listed stack: React in 6 of 9 · 2019–2025");
    expect(techSummary(ten, "python")).toBe("Across all products with a listed stack: Python in 4 of 9 · 2021–2025");
    expect(techSummary(ten, "astro")).toBe("Across all products with a listed stack: Astro in 1 of 9");
    expect(techSummary(ten, "cobol")).toBeNull();
    expect(yearSpan([])).toBeNull();
  });

  it("counts technologies within the active category, agreeing with the filtered result", () => {
    const ten = toProducts(TEN);
    const all = techCounts(ten, null);
    expect(all.get("react")).toBe(6);
    expect(all.get("python")).toBe(4);
    const commerce = techCounts(ten, "commerce");
    expect(commerce.get("python")).toBeUndefined(); // shown as (0): none in Commerce
    expect(filterProducts(ten, { channel: "commerce", tech: "python" })).toHaveLength(0);
    const biz = techCounts(ten, "business-systems");
    expect(biz.get("react")).toBe(filterProducts(ten, { channel: "business-systems", tech: "react" }).length);
    expect(biz.get("react")).toBe(2);
    // The product with no listed stack adds to no technology count.
    expect([...techCounts(ten, "saas-platforms").values()].every((n) => n === 1)).toBe(true);
  });

  it("prints a site's root address without a lone trailing slash, and keeps every other address whole", () => {
    expect(printableUrl("https://analytics.example.com/")).toBe("https://analytics.example.com");
    expect(printableUrl("https://example.com/docs/start/")).toBe("https://example.com/docs/start/");
    expect(printableUrl("https://example.com/?ref=cv")).toBe("https://example.com/?ref=cv");
    expect(printableUrl("not a url")).toBe("not a url");
  });

  it("words the filtered result so it never reads as a portfolio total", () => {
    expect(matchLabel(0)).toBe("0 matching products");
    expect(matchLabel(1)).toBe("1 matching product");
    expect(matchLabel(3)).toBe("3 matching products");
  });

  it("ignores filter values that do not exist", () => {
    const ten = toProducts(TEN);
    expect(sanitizeFilter(ten, { channel: "nope", tech: "react" })).toEqual({ channel: null, tech: "react" });
    expect(sanitizeFilter(toProducts(ONE), { channel: "business-systems", tech: "react" })).toEqual({ channel: null, tech: null });
  });
});

describe("selection and URL state", () => {
  const ten = toProducts(TEN);

  it("keeps the selection while it matches, else the first match, else nothing", () => {
    const biz = filterProducts(ten, { channel: "business-systems", tech: null });
    expect(nextSelection(biz, "fixture-field")).toBe("fixture-field");
    expect(nextSelection(biz, "fixture-clinic")).toBe("fixture-ledger");
    expect(nextSelection([], "fixture-clinic")).toBeNull();
  });

  it("round-trips filters through the query string and keeps other parameters", () => {
    expect(readFilter("?category=websites&tech=next-js")).toEqual({ channel: "websites", tech: "next-js" });
    expect(writeFilter("?utm=x", { channel: "websites", tech: null })).toBe("?utm=x&category=websites");
    expect(writeFilter("?category=websites&tech=react", { channel: null, tech: null })).toBe("");
  });

  it("makes stable ids from labels", () => {
    expect(toId("AI & automation")).toBe("ai-automation");
    expect(toId("Next.js")).toBe("next-js");
    expect(toId("C#")).toBe("csharp");
    expect(toId("C++")).toBe("cplusplus");
    expect(countLabel(1)).toBe("1 product");
    expect(countLabel(4)).toBe("4 products");
  });
});
