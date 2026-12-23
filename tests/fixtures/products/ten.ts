import type { ProductSource } from "../../../src/content/products/types";
import { MEDIA, RECORDS } from "./catalog";

/** TEST ONLY — ten approved products plus one unpublishable record. */
export const PRODUCT_SOURCE: ProductSource = {
  records: [
    RECORDS.ledger,
    RECORDS.intake,
    RECORDS.clinic,
    RECORDS.storefront,
    RECORDS.analytics,
    RECORDS.assistant,
    RECORDS.field,
    RECORDS.marketing,
    RECORDS.unpublishable,
    RECORDS.inventory,
    RECORDS.learning,
  ],
  media: MEDIA,
  verifyFiles: false,
};
