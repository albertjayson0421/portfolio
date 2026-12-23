/**
 * Products for the v2 wall ("The Control Room", handoff/DESIGN.md).
 *
 * Records are transcribed by hand from handoff/SITES.md once Albert confirms
 * them; media is written by scripts/capture-products.mjs. Nothing here is
 * inferred: a field that was not supplied stays undefined and is omitted from
 * every view.
 */

export type StackGroup = "frontend" | "backend" | "data" | "infra" | "ai";

export const STACK_GROUPS: readonly { key: StackGroup; label: string }[] = [
  { key: "frontend", label: "Frontend" },
  { key: "backend", label: "Backend" },
  { key: "data", label: "Data" },
  { key: "infra", label: "Infrastructure" },
  { key: "ai", label: "AI" },
];

/**
 * "public": the product may be named and shown (recordings, domain and a live
 * link still need their own assets and checks).
 * "anonymous": only the approved anonymous description may be shown — text
 * only: no domain, no link, no screen, no recording.
 */
export type Permission = "public" | "anonymous";

export interface ProductRecord {
  /** URL segment under /work/; must not collide with a résumé case study. */
  slug: string;
  /** Public name, or the approved anonymous title. */
  name: string;
  permission: Permission;
  /** Albert's own contribution, as he stated it. Required to publish. */
  role: string;
  category?: string;
  /** What it is for — one line. */
  purpose?: string;
  /** Who uses it. */
  audience?: string;
  /** Where it was built (employer, freelance, own product). */
  context?: string;
  /** e.g. "2021" or "2019–2022". */
  years?: string;
  team?: string;
  stack?: Partial<Record<StackGroup, string[]>>;
  /** A result Albert can stand behind, in his words. */
  outcome?: string;
  /** "Client work, shown with permission" — only when actually confirmed. */
  clientPermission?: boolean;
  /** Public only. Shown as text; never as a fake address bar. */
  domain?: string;
  /** Public only. Linked only after a reachability check (see media). */
  url?: string;
  /** Optional longer story for the product page. */
  story?: { problem?: string; contribution?: string; technology?: string; outcome?: string };
}

export interface ImageRendition {
  /** Fallback JPEG/PNG path; AVIF/WebP siblings when available. */
  src: string;
  avif?: string;
  webp?: string;
  width: number;
  height: number;
}

export interface ImageAsset extends ImageRendition {
  /** Optional half-size rendition, used where the image shows small (wall monitors). */
  small?: ImageRendition;
}

export interface VideoAsset {
  mp4: string;
  webm?: string;
  width: number;
  height: number;
  durationSec: number;
}

export interface TourAsset extends VideoAsset {
  /** What the recording shows, in order — the descriptive transcript. */
  transcript: string[];
  chapters?: { start: number; title: string }[];
}

/** Written by scripts/capture-products.mjs; one entry per product slug. */
export interface ProductMedia {
  /** ISO date the recordings were captured (YYYY-MM-DD). */
  capturedOn: string;
  /** ISO date the public URL last answered 2xx/3xx from the capture machine. */
  urlCheckedOn?: string;
  poster?: ImageAsset;
  loop?: VideoAsset;
  tour?: TourAsset;
  mobilePoster?: ImageAsset;
  mobileTour?: TourAsset;
}

/** What a page may show for one product, after every rule is applied. */
export interface Product {
  slug: string;
  /** 1-based channel number in curated order. */
  channel: number;
  name: string;
  anonymous: boolean;
  role: string;
  category?: string;
  purpose?: string;
  audience?: string;
  context?: string;
  years?: string;
  team?: string;
  stack: Partial<Record<StackGroup, string[]>>;
  /** Flattened stack, display order, de-duplicated. */
  technologies: string[];
  outcome?: string;
  clientPermission: boolean;
  domain?: string;
  /** Only when public, supplied and reachability-checked. */
  liveUrl?: string;
  media?: ProductMedia;
  story: { problem?: string; contribution?: string; technology?: string; outcome?: string };
}

export interface ProductSource {
  records: readonly ProductRecord[];
  media: Readonly<Record<string, ProductMedia>>;
  /** Check that media files exist under public/ (off for test fixtures). */
  verifyFiles: boolean;
}
