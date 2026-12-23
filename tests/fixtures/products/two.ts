import type { ProductSource } from "../../../src/content/products/types";
import { MEDIA, RECORDS } from "./catalog";

/** TEST ONLY — two approved products: two categories, both with a listed stack. */
export const PRODUCT_SOURCE: ProductSource = {
  records: [RECORDS.ledger, RECORDS.intake],
  media: MEDIA,
  verifyFiles: false,
};
