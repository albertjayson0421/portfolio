import { describe, expect, it } from "vitest";
import {
  SAMPLE_OPENING_QTY,
  SAMPLE_RECEIPTS,
  applyConcurrently,
  applyReceipt,
  sampleInventory,
} from "@/lib/inventory";

describe("inventory ledger", () => {
  it("applies a receipt once", () => {
    const { state, outcome } = applyReceipt(sampleInventory(), SAMPLE_RECEIPTS.first);
    expect(outcome).toBe("applied");
    expect(state.onHand).toBe(SAMPLE_OPENING_QTY + 24);
  });

  it("ignores the same receipt arriving twice — stock rises only once", () => {
    const once = applyReceipt(sampleInventory(), SAMPLE_RECEIPTS.first).state;
    const twice = applyReceipt(once, SAMPLE_RECEIPTS.first);
    expect(twice.outcome).toBe("duplicate");
    expect(twice.state.onHand).toBe(64);
    expect(twice.entry.delta).toBe(0);
    expect(twice.state.ledger.at(-1)?.kind).toBe("duplicate-ignored");
    // The comparison counter shows what would have happened without the key.
    expect(twice.state.naiveOnHand).toBe(88);
  });

  it("serialises two simultaneous deliveries of the same receipt", () => {
    const { state, outcomes } = applyConcurrently(sampleInventory(), [
      SAMPLE_RECEIPTS.first,
      SAMPLE_RECEIPTS.first,
    ]);
    expect(outcomes).toEqual(["applied", "duplicate"]);
    expect(state.onHand).toBe(64);
  });

  it("still applies a different receipt", () => {
    let state = applyReceipt(sampleInventory(), SAMPLE_RECEIPTS.first).state;
    state = applyReceipt(state, SAMPLE_RECEIPTS.first).state;
    state = applyReceipt(state, SAMPLE_RECEIPTS.second).state;
    expect(state.onHand).toBe(74);
    expect(state.ledger.map((e) => e.kind)).toEqual([
      "opening",
      "received",
      "duplicate-ignored",
      "received",
    ]);
  });

  it("rejects receipts for another SKU or with invalid quantities", () => {
    expect(() =>
      applyReceipt(sampleInventory(), { ...SAMPLE_RECEIPTS.first, sku: "OTHER" }),
    ).toThrow();
    expect(() => applyReceipt(sampleInventory(), { ...SAMPLE_RECEIPTS.first, qty: 0 })).toThrow();
  });
});
