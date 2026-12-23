/**
 * The production product source. Resolved through the "portfolio-product-source"
 * alias (tsconfig paths, next.config, vitest) so a fixture build can swap in
 * test data without that data ever entering the production bundle.
 */
import media from "./media.json" with { type: "json" };
import { PRODUCT_RECORDS } from "./records";
import type { ProductMedia, ProductSource } from "./types";

export const PRODUCT_SOURCE: ProductSource = {
  records: PRODUCT_RECORDS,
  media: media as Record<string, ProductMedia>,
  verifyFiles: true,
};
