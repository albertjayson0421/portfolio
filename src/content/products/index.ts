/**
 * Server-side access to the published products (checks media files exist).
 * Client components receive plain Product objects as props.
 */
import fs from "node:fs";
import path from "node:path";
import { PRODUCT_SOURCE } from "portfolio-product-source";
import { toProducts } from "./logic";
import type { Product } from "./types";

const PUBLIC_DIR = path.join(process.cwd(), "public");

function fileExists(publicPath: string): boolean {
  if (!publicPath.startsWith("/")) return false;
  try {
    return fs.statSync(path.join(PUBLIC_DIR, publicPath)).isFile();
  } catch {
    return false;
  }
}

let cache: Product[] | null = null;

/** Published products in curated order (cached per server process). */
export function getProducts(): Product[] {
  cache ??= toProducts(PRODUCT_SOURCE, fileExists);
  return cache;
}

export function getProduct(slug: string): Product | undefined {
  return getProducts().find((p) => p.slug === slug);
}

/** Previous / next channel, wrapping around. */
export function neighbours(slug: string): { prev: Product; next: Product } | null {
  const all = getProducts();
  const i = all.findIndex((p) => p.slug === slug);
  if (i < 0 || all.length < 2) return null;
  return { prev: all[(i - 1 + all.length) % all.length], next: all[(i + 1) % all.length] };
}
