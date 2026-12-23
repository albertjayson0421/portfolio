import { describe, expect, it } from "vitest";
import {
  CORRECT_TOTAL,
  DUPLICATE_INVOICE_ID,
  MISPRINTED_TOTAL,
  NEW_INVOICE_ID,
  SAMPLE_REGISTER,
  expectedTotal,
  formatIsoDate,
  makeSampleInvoice,
  validateInvoice,
} from "@/lib/invoice";
import { formatPeso, parsePeso } from "@/lib/money";

describe("sample invoice arithmetic", () => {
  it("adds 3 × ₱1,200 and 2 × ₱450 to ₱4,500", () => {
    expect(expectedTotal(makeSampleInvoice().lines)).toBe(4500);
  });
});

describe("invoice validation — the four paths", () => {
  it("path 1: a clean invoice is ready to approve", () => {
    const result = validateInvoice(makeSampleInvoice(), SAMPLE_REGISTER);
    expect(result.route).toBe("approve");
    expect(result.total.pass).toBe(true);
    expect(result.duplicate.pass).toBe(true);
    expect(result.reasons).toEqual([]);
  });

  it("path 2: a printed total of ₱4,950 goes to review with a ₱450 difference", () => {
    const result = validateInvoice(makeSampleInvoice({ printedTotal: MISPRINTED_TOTAL }), SAMPLE_REGISTER);
    expect(result.route).toBe("review");
    expect(result.label).toBe("Needs review");
    expect(result.total).toMatchObject({ pass: false, expected: 4500, printed: 4950, difference: 450 });
    expect(result.reasons).toEqual(["Printed ₱4,950 · expected ₱4,500 · difference ₱450"]);
  });

  it("path 3: correcting the value and rerunning clears the review", () => {
    const broken = makeSampleInvoice({ printedTotal: MISPRINTED_TOTAL });
    expect(validateInvoice(broken, SAMPLE_REGISTER).route).toBe("review");
    const corrected = { ...broken, printedTotal: parsePeso("4,500") ?? -1 };
    const rerun = validateInvoice(corrected, SAMPLE_REGISTER);
    expect(rerun.route).toBe("approve");
    expect(rerun.total.difference).toBe(0);
  });

  it("path 3b: a wrong correction is caught again with the new difference", () => {
    const corrected = makeSampleInvoice({ printedTotal: 4600 });
    const rerun = validateInvoice(corrected, SAMPLE_REGISTER);
    expect(rerun.route).toBe("review");
    expect(rerun.total.difference).toBe(100);
  });

  it("path 4: a duplicate ID is held even when the totals match", () => {
    const result = validateInvoice(makeSampleInvoice({ id: DUPLICATE_INVOICE_ID }), SAMPLE_REGISTER);
    expect(result.total.pass).toBe(true);
    expect(result.route).toBe("hold");
    expect(result.label).toBe("On hold");
    expect(result.duplicate.duplicateOf?.id).toBe("INV-0417");
    expect(result.reasons).toEqual(["Duplicate ID · INV-0417 was already processed on 12 Nov 2026"]);
  });

  it("both faults together: held, with both reasons reported", () => {
    const result = validateInvoice(
      makeSampleInvoice({ id: DUPLICATE_INVOICE_ID, printedTotal: MISPRINTED_TOTAL }),
      SAMPLE_REGISTER,
    );
    expect(result.route).toBe("hold");
    expect(result.reasons).toHaveLength(2);
    expect(result.reasons[1]).toContain("difference ₱450");
  });

  it("duplicate matching ignores case and surrounding spaces", () => {
    const result = validateInvoice(makeSampleInvoice({ id: "  inv-0417 " }), SAMPLE_REGISTER);
    expect(result.route).toBe("hold");
  });

  it("the new ID is not in the register", () => {
    expect(SAMPLE_REGISTER.some((r) => r.id === NEW_INVOICE_ID)).toBe(false);
    expect(CORRECT_TOTAL).toBe(4500);
  });
});

describe("money helpers", () => {
  it("formats pesos", () => {
    expect(formatPeso(4500)).toBe("₱4,500");
    expect(formatPeso(-450)).toBe("−₱450");
  });
  it("parses common inputs and rejects nonsense", () => {
    expect(parsePeso("₱4,500")).toBe(4500);
    expect(parsePeso(" 4 950 ")).toBe(4950);
    expect(parsePeso("PHP4500")).toBe(4500);
    expect(parsePeso("4.5k")).toBeNull();
    expect(parsePeso("")).toBeNull();
    expect(parsePeso("-20")).toBeNull();
  });
  it("formats ISO dates without timezone shifts", () => {
    expect(formatIsoDate("2026-11-12")).toBe("12 Nov 2026");
  });
});
