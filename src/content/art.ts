/**
 * Optimised renditions of Codex's art masters (see scripts/optimize-art.mjs).
 * All images are original concept art of fictional objects — not product
 * screenshots and not evidence of any historical system.
 */
export interface ArtImage {
  name: string;
  width: number;
  height: number;
  widths: readonly number[];
  alt: string;
  /** object-position used when the frame crops the image. */
  focus: string;
}

function art(name: string, width: number, height: number, widths: number[], alt: string, focus = "50% 50%"): ArtImage {
  return { name, width, height, widths, alt, focus };
}

export const ART = {
  hero: art(
    "hero",
    1774,
    887,
    [960, 1440, 1774],
    "A paper sheet passes through three glass plates in a graphite instrument.",
    "100% 50%",
  ),
  heroCrop: art(
    "hero-crop",
    1050,
    750,
    [700, 1050],
    "A paper sheet passes through three glass plates in a graphite instrument.",
  ),
  document: art("document", 1672, 941, [640, 960, 1280, 1672], "A red registration pin beside paper and an optical lens.", "38% 50%"),
  search: art("search", 1774, 887, [640, 960, 1280, 1774], "An indexed stack of paper under a narrow light.", "62% 50%"),
  inventory: art("inventory", 1672, 941, [640, 960, 1280, 1672], "Two blank tags meet at a single metal gate.", "50% 50%"),
} as const;

export type ArtKey = keyof typeof ART;

export function srcSet(image: ArtImage, format: "avif" | "webp" | "jpg"): string {
  return image.widths.map((w) => `/art/${image.name}-${w}.${format} ${w}w`).join(", ");
}

export function fallbackSrc(image: ArtImage): string {
  const w = image.widths[Math.min(1, image.widths.length - 1)];
  return `/art/${image.name}-${w}.jpg`;
}
