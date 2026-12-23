/**
 * Pure rules for the product wall (no file system; safe in client code).
 * Every rule comes from handoff/DESIGN.md v2 ("Source and publication
 * boundary", "Monitors, channels and states").
 */
import { STACK_GROUPS, type Product, type ProductMedia, type ProductRecord, type ProductSource } from "./types";

const filled = (s: string | undefined): s is string => typeof s === "string" && s.trim().length > 0;

/**
 * Records that may be published, in curated order, with everything that is not
 * allowed stripped. `fileExists` is checked for every media path when the
 * source asks for it (production); a missing file drops that asset only.
 */
export function toProducts(source: ProductSource, fileExists: (publicPath: string) => boolean = () => true): Product[] {
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const r of source.records) {
    if (!isPublishable(r)) continue;
    if (seen.has(r.slug)) throw new Error(`Duplicate product slug: ${r.slug}`);
    seen.add(r.slug);
    const anonymous = r.permission === "anonymous";
    // Stack is text, so anonymous entries may keep it.
    const stack = cleanStack(r.stack);
    const media = anonymous ? undefined : usableMedia(source.media[r.slug], source.verifyFiles ? fileExists : () => true);
    out.push({
      slug: r.slug,
      channel: out.length + 1,
      name: r.name.trim(),
      anonymous,
      role: r.role.trim(),
      category: trimmed(r.category),
      purpose: trimmed(r.purpose),
      audience: trimmed(r.audience),
      context: trimmed(r.context),
      years: trimmed(r.years),
      team: trimmed(r.team),
      stack,
      technologies: flatten(stack),
      outcome: trimmed(r.outcome),
      clientPermission: !anonymous && r.clientPermission === true,
      domain: anonymous ? undefined : trimmed(r.domain),
      // A live link needs an approved URL and an actual reachability check.
      liveUrl: !anonymous && filled(r.url) && media?.urlCheckedOn ? r.url!.trim() : undefined,
      media,
      story: {
        problem: trimmed(r.story?.problem),
        contribution: trimmed(r.story?.contribution),
        technology: trimmed(r.story?.technology),
        outcome: trimmed(r.story?.outcome),
      },
    });
  }
  return out;
}

/** Identity (or approved anonymous description), contribution and permission. */
export function isPublishable(r: ProductRecord): boolean {
  return filled(r.slug) && filled(r.name) && filled(r.role) && (r.permission === "public" || r.permission === "anonymous");
}

function trimmed(s: string | undefined) {
  return filled(s) ? s.trim() : undefined;
}

function cleanStack(stack: ProductRecord["stack"]): Product["stack"] {
  const out: Product["stack"] = {};
  if (!stack) return out;
  for (const { key } of STACK_GROUPS) {
    const list = (stack[key] ?? []).map((t) => t.trim()).filter(Boolean);
    if (list.length) out[key] = [...new Set(list)];
  }
  return out;
}

function flatten(stack: Product["stack"]): string[] {
  const all: string[] = [];
  const keys = new Set<string>();
  for (const { key } of STACK_GROUPS) {
    for (const t of stack[key] ?? []) {
      const k = t.toLowerCase();
      if (!keys.has(k)) {
        keys.add(k);
        all.push(t);
      }
    }
  }
  return all;
}

function usableMedia(m: ProductMedia | undefined, exists: (p: string) => boolean): ProductMedia | undefined {
  if (!m || !filled(m.capturedOn)) return undefined;
  const okRendition = <T extends { src: string; avif?: string; webp?: string }>(img: T | undefined): T | undefined =>
    img && exists(img.src) ? { ...img, avif: img.avif && exists(img.avif) ? img.avif : undefined, webp: img.webp && exists(img.webp) ? img.webp : undefined } : undefined;
  const okImage = (img: ProductMedia["poster"]) => {
    const full = okRendition(img);
    return full ? { ...full, small: okRendition(img?.small) } : undefined;
  };
  const okVideo = <T extends { mp4: string; webm?: string }>(v: T | undefined) =>
    v && exists(v.mp4) ? { ...v, webm: v.webm && exists(v.webm) ? v.webm : undefined } : undefined;
  return {
    capturedOn: m.capturedOn,
    urlCheckedOn: m.urlCheckedOn,
    poster: okImage(m.poster),
    loop: okVideo(m.loop),
    tour: okVideo(m.tour),
    mobilePoster: okImage(m.mobilePoster),
    mobileTour: okVideo(m.mobileTour),
  };
}

/* ------------------------------------------------------------------------ */
/* Channels (categories) and the stack finder                                */
/* ------------------------------------------------------------------------ */

export interface Channel {
  id: string;
  label: string;
  count: number;
}

export function toId(label: string): string {
  return label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s.+#-]/g, "")
    .replace(/[\s.]+/g, "-")
    .replace(/\+/g, "plus")
    .replace(/#/g, "sharp")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Categories actually present, in curated order of first appearance. */
export function channelsOf(products: readonly Product[]): Channel[] {
  const map = new Map<string, Channel>();
  for (const p of products) {
    if (!p.category) continue;
    const id = toId(p.category);
    const c = map.get(id);
    if (c) c.count++;
    else map.set(id, { id, label: p.category, count: 1 });
  }
  return [...map.values()];
}

export interface Technology {
  id: string;
  label: string;
  count: number;
}

/** Technologies from confirmed stack fields only; most used first. */
export function technologiesOf(products: readonly Product[]): Technology[] {
  const map = new Map<string, Technology>();
  for (const p of products) {
    for (const t of p.technologies) {
      const id = toId(t);
      const e = map.get(id);
      if (e) e.count++;
      else map.set(id, { id, label: t, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export const withStack = (products: readonly Product[]) => products.filter((p) => p.technologies.length > 0);

/** Filters show only when they can actually narrow something down. */
export function wallControls(products: readonly Product[]) {
  const channels = channelsOf(products);
  return {
    channels,
    showChannels: channels.length >= 2,
    technologies: technologiesOf(products),
    showStackFinder: withStack(products).length >= 2,
  };
}

export interface WallFilter {
  channel: string | null;
  tech: string | null;
}

/** Category AND technology. A product with unknown stack never matches a technology. */
export function filterProducts(products: readonly Product[], f: WallFilter): Product[] {
  return products.filter(
    (p) =>
      (!f.channel || (p.category && toId(p.category) === f.channel)) &&
      (!f.tech || p.technologies.some((t) => toId(t) === f.tech)),
  );
}

/** Drop filter values that do not exist (stale or hand-edited URLs). */
export function sanitizeFilter(products: readonly Product[], f: WallFilter): WallFilter {
  const c = wallControls(products);
  return {
    channel: c.showChannels && f.channel && c.channels.some((x) => x.id === f.channel) ? f.channel : null,
    tech: c.showStackFinder && f.tech && c.technologies.some((x) => x.id === f.tech) ? f.tech : null,
  };
}

/**
 * Keep the selection if it still matches; otherwise the first match; null
 * when nothing matches (the program shows its resettable empty state).
 */
export function nextSelection(matches: readonly Product[], current: string | null): string | null {
  if (current && matches.some((p) => p.slug === current)) return current;
  return matches[0]?.slug ?? null;
}

/** "4 products", "1 product". */
export const countLabel = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;

/** The filtered result, worded so it never reads as a portfolio total: "0 matching products". */
export const matchLabel = (n: number) => `${n} matching ${n === 1 ? "product" : "products"}`;

/**
 * How many products in the active category list each technology (the counts
 * beside the stack finder's options), so they agree with the filtered result.
 * Products with no listed stack are left out, never counted as non-matches.
 */
export function techCounts(products: readonly Product[], channel: string | null): Map<string, number> {
  const pool = filterProducts(products, { channel, tech: null });
  return new Map(technologiesOf(pool).map((t) => [t.id, t.count]));
}

/**
 * A technology across the whole portfolio, always labelled as such so it is
 * never read as the filtered result: "Across all products with a listed
 * stack: React in 6 of 9 · 2019–2025". The year span appears only when every
 * matching product supplied its years.
 */
export function techSummary(products: readonly Product[], techId: string): string | null {
  const t = technologiesOf(products).find((x) => x.id === techId);
  if (!t) return null;
  const listed = withStack(products).length;
  const matching = products.filter((p) => p.technologies.some((x) => toId(x) === techId));
  const span = yearSpan(matching);
  return `Across all products with a listed stack: ${t.label} in ${t.count} of ${listed}${span ? ` · ${span}` : ""}`;
}

export function yearSpan(products: readonly Product[]): string | null {
  if (!products.length) return null;
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of products) {
    const years = (p.years ?? "").match(/\b(19|20)\d{2}\b/g);
    if (!years) return null;
    for (const y of years.map(Number)) {
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
  }
  return lo === hi ? String(lo) : `${lo}–${hi}`;
}

/** "3 products · 2 categories" — only from published records; null at zero. */
export function proofLine(products: readonly Product[]): string | null {
  if (!products.length) return null;
  const n = channelsOf(products).length;
  return n ? `${countLabel(products.length)} · ${n} ${n === 1 ? "category" : "categories"}` : countLabel(products.length);
}

/** Up to `max` technologies for a one-line stack summary. */
export const shortStack = (p: Product, max = 3) => p.technologies.slice(0, max);

/** A site's root address prints without its trailing slash: the same address, and no lone "/" on a wrapped line. */
export function printableUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname === "/" && !u.search && !u.hash ? u.origin : url;
  } catch {
    return url;
  }
}

/* ------------------------------------------------------------------------ */
/* URL state                                                                 */
/* ------------------------------------------------------------------------ */

export function readFilter(search: string): WallFilter {
  const q = new URLSearchParams(search);
  return { channel: q.get("category") || null, tech: q.get("tech") || null };
}

/** Writes the filter into a query string, keeping unrelated parameters. */
export function writeFilter(search: string, f: WallFilter): string {
  const q = new URLSearchParams(search);
  if (f.channel) q.set("category", f.channel);
  else q.delete("category");
  if (f.tech) q.set("tech", f.tech);
  else q.delete("tech");
  const s = q.toString();
  return s ? `?${s}` : "";
}
