/**
 * Invoice validation used by the interactive reconstruction.
 *
 * What is real here: the arithmetic check and the duplicate-ID lookup run in
 * this code, in the visitor's browser. What is not: the "extracted" fields are
 * preset sample data (no OCR or language model runs in the demo), and routing
 * is simulated (nothing is sent anywhere).
 */
import { formatPeso } from "./money";

export type SourceField = "invoiceId" | "lineItems" | "printedTotal";
export type RuleId = "line-arithmetic" | "total-matches" | "unique-id";
export type Route = "approve" | "review" | "hold";

export interface LineItem {
  id: string;
  description: string;
  qty: number;
  /** Integer pesos. */
  unitPrice: number;
}

export interface InvoiceDocument {
  id: string;
  supplier: string;
  billTo: string;
  issued: string; // ISO date
  lines: LineItem[];
  /** The total as printed on the page (integer pesos). */
  printedTotal: number;
}

export interface ProcessedInvoice {
  id: string;
  processedOn: string; // ISO date
  total: number;
}

export interface TotalCheck {
  rule: "total-matches";
  field: "printedTotal";
  pass: boolean;
  expected: number;
  printed: number;
  /** printed − expected; 0 when they agree. */
  difference: number;
}

export interface DuplicateCheck {
  rule: "unique-id";
  field: "invoiceId";
  pass: boolean;
  invoiceId: string;
  duplicateOf: ProcessedInvoice | null;
}

export interface ValidationResult {
  route: Route;
  total: TotalCheck;
  duplicate: DuplicateCheck;
  /** Human-readable reasons, one per failed check, in display order. */
  reasons: string[];
  /** Short label for the status panel. */
  label: "Ready to approve" | "Needs review" | "On hold";
  /** What happens next, in plain words. */
  nextStep: string;
}

export function lineAmount(line: LineItem): number {
  return line.qty * line.unitPrice;
}

/** Recomputes the total from the line items (qty × unit price, summed). */
export function expectedTotal(lines: readonly LineItem[]): number {
  return lines.reduce((sum, line) => sum + lineAmount(line), 0);
}

export function checkTotal(doc: InvoiceDocument): TotalCheck {
  const expected = expectedTotal(doc.lines);
  const difference = doc.printedTotal - expected;
  return {
    rule: "total-matches",
    field: "printedTotal",
    pass: difference === 0,
    expected,
    printed: doc.printedTotal,
    difference,
  };
}

export function checkDuplicate(
  doc: InvoiceDocument,
  register: readonly ProcessedInvoice[],
): DuplicateCheck {
  const normalized = doc.id.trim().toUpperCase();
  const match = register.find((p) => p.id.trim().toUpperCase() === normalized) ?? null;
  return {
    rule: "unique-id",
    field: "invoiceId",
    pass: match === null,
    invoiceId: doc.id,
    duplicateOf: match,
  };
}

/**
 * Runs both checks and decides the route.
 * - A duplicate ID always produces a hold, even when the totals agree.
 * - A total mismatch produces a review (the workflow pauses).
 * - When both fail, the hold wins and both reasons are reported.
 */
export function validateInvoice(
  doc: InvoiceDocument,
  register: readonly ProcessedInvoice[],
): ValidationResult {
  const total = checkTotal(doc);
  const duplicate = checkDuplicate(doc, register);
  const reasons: string[] = [];

  if (!duplicate.pass && duplicate.duplicateOf) {
    reasons.push(
      `Duplicate ID · ${duplicate.invoiceId} was already processed on ${formatIsoDate(
        duplicate.duplicateOf.processedOn,
      )}`,
    );
  }
  if (!total.pass) {
    reasons.push(
      `Printed ${formatPeso(total.printed)} · expected ${formatPeso(total.expected)} · difference ${formatPeso(
        Math.abs(total.difference),
      )}`,
    );
  }

  if (!duplicate.pass) {
    return {
      route: "hold",
      total,
      duplicate,
      reasons,
      label: "On hold",
      nextStep: total.pass
        ? "Held before payment. A person confirms whether this is the same invoice."
        : "Held before payment. A person checks the duplicate ID and the amount.",
    };
  }
  if (!total.pass) {
    return {
      route: "review",
      total,
      duplicate,
      reasons,
      label: "Needs review",
      nextStep: "Paused and sent to the review queue with the printed total highlighted.",
    };
  }
  return {
    route: "approve",
    total,
    duplicate,
    reasons,
    label: "Ready to approve",
    nextStep: "Both checks passed. Ready for approval (simulated: nothing is sent).",
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-12" → "12 Nov 2026" without timezone surprises. */
export function formatIsoDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const [, y, m, d] = match;
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

/* ------------------------------------------------------------------ */
/* Sample data — fictional, for the reconstruction only.              */
/* ------------------------------------------------------------------ */

export const SAMPLE_LINES: readonly LineItem[] = [
  { id: "L1", description: "Archival paper, ream", qty: 3, unitPrice: 1200 },
  { id: "L2", description: "Index tabs, box", qty: 2, unitPrice: 450 },
];

export const SAMPLE_REGISTER: readonly ProcessedInvoice[] = [
  { id: "INV-0415", processedOn: "2026-11-03", total: 2600 },
  { id: "INV-0416", processedOn: "2026-11-07", total: 1850 },
  { id: "INV-0417", processedOn: "2026-11-12", total: 4500 },
];

export const NEW_INVOICE_ID = "INV-0418";
export const DUPLICATE_INVOICE_ID = "INV-0417";
export const CORRECT_TOTAL = 4500;
export const MISPRINTED_TOTAL = 4950;

export function makeSampleInvoice(
  overrides: Partial<Pick<InvoiceDocument, "id" | "printedTotal">> = {},
): InvoiceDocument {
  return {
    id: overrides.id ?? NEW_INVOICE_ID,
    supplier: "Sample Supplier Co.",
    billTo: "Demo Operations Ltd.",
    issued: "2026-11-14",
    lines: SAMPLE_LINES.map((l) => ({ ...l })),
    printedTotal: overrides.printedTotal ?? CORRECT_TOTAL,
  };
}
