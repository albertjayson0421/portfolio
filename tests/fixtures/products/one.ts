import type { ProductSource } from "../../../src/content/products/types";
import { MEDIA, RECORDS } from "./catalog";

/** TEST ONLY — one approved product. */
export const PRODUCT_SOURCE: ProductSource = {
  records: [RECORDS.ledger],
  media: MEDIA,
  verifyFiles: false,
};
