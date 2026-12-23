import type { ProductSource } from "../../../src/content/products/types";
import { MEDIA, RECORDS } from "./catalog";

/** TEST ONLY — fewer than ten: three categories, one listed stack (no stack finder). */
export const PRODUCT_SOURCE: ProductSource = {
  records: [
    RECORDS.ledger,
    { ...RECORDS.clinic, stack: undefined },
    { ...RECORDS.assistant, stack: undefined },
    { ...RECORDS.marketing, stack: undefined },
  ],
  media: MEDIA,
  verifyFiles: false,
};
