import type { Metadata } from "next";
import card from "./social-card.json";
import { person } from "./site";

/**
 * The v2 social card: Codex's square-safe design
 * (handoff/art/v2-social-square-safe.svg), rendered in the app's Inter by
 * scripts/make-og.mjs, which writes social-card.json. The file name carries a
 * hash of the image, so a changed card always has a new address and no
 * platform can reuse a cached older one.
 */
export const SOCIAL_IMAGE = {
  url: card.url,
  width: card.width,
  height: card.height,
  type: "image/jpeg",
  alt: `${person.displayName}, ${person.role}`,
} as const;

/** "Work · Albert Arguelles", matching the document title template. */
export const pageTitle = (title: string) => `${title} · ${person.displayName}`;

/**
 * Open Graph and Twitter tags for one page: its own title, description and
 * URL with the shared card. (A page that sets no openGraph inherits the home
 * page's, including its URL, so every route passes its own.)
 */
export function socialMetadata({
  title,
  description,
  path,
  article = false,
}: {
  title: string;
  description: string;
  path: string;
  article?: boolean;
}): Pick<Metadata, "openGraph" | "twitter"> {
  const og = { title, description, url: path, siteName: person.displayName, locale: "en_US", images: [SOCIAL_IMAGE] };
  return {
    openGraph: article ? { ...og, type: "article" } : { ...og, type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [SOCIAL_IMAGE] },
  };
}
