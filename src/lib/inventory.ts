/**
 * Inventory ledger used by the inventory-operations reconstruction.
 *
 * Each goods receipt carries a key (its receipt number). The ledger records
 * keys it has applied, so a receipt delivered twice — by a retry, a resend or
 * two workers at once — increases stock only once. The "naive" counter shows
 * what a ledger without the key would have done, for comparison.
 */

export interface Receipt {
  /** Receipt number; doubles as the idempotency key. */
  id: string;
  sku: string;
  qty: number;
  from: string;
}

export type LedgerEntryKind = "opening" | "received" | "duplicate-ignored";

export interface LedgerEntry {
  seq: number;
  kind: LedgerEntryKind;
  receiptId: string | null;
  delta: number;
  onHandAfter: number;
  note: string;
}

export interface InventoryState {
  sku: string;
  description: string;
  onHand: number;
  /** What a counter without receipt keys would show. */
  naiveOnHand: number;
  appliedKeys: readonly string[];
  ledger: readonly LedgerEntry[];
}

export type ApplyOutcome = "applied" | "duplicate";

export interface ApplyResult {
  state: InventoryState;
  outcome: ApplyOutcome;
  entry: LedgerEntry;
}

export function createInventory(sku: string, description: string, openingQty: number): InventoryState {
  return {
    sku,
    description,
    onHand: openingQty,
    naiveOnHand: openingQty,
    appliedKeys: [],
    ledger: [
      {
        seq: 1,
        kind: "opening",
        receiptId: null,
        delta: 0,
        onHandAfter: openingQty,
        note: "Opening balance",
      },
    ],
  };
}

function keyOf(receipt: Receipt): string {
  return receipt.id.trim().toUpperCase();
}

/** Applies a receipt once. A repeated key is recorded but changes nothing. */
export function applyReceipt(state: InventoryState, receipt: Receipt): ApplyResult {
  if (receipt.sku !== state.sku) {
    throw new Error(`Receipt ${receipt.id} is for ${receipt.sku}, not ${state.sku}`);
  }
  if (!Number.isInteger(receipt.qty) || receipt.qty <= 0) {
    throw new Error(`Receipt ${receipt.id} has an invalid quantity`);
  }

  const key = keyOf(receipt);
  const seq = state.ledger.length + 1;
  const naiveOnHand = state.naiveOnHand + receipt.qty;

  if (state.appliedKeys.includes(key)) {
    const entry: LedgerEntry = {
      seq,
      kind: "duplicate-ignored",
      receiptId: receipt.id,
      delta: 0,
      onHandAfter: state.onHand,
      note: `${receipt.id} already applied — stock unchanged`,
    };
    return {
      outcome: "duplicate",
      entry,
      state: { ...state, naiveOnHand, ledger: [...state.ledger, entry] },
    };
  }

  const onHand = state.onHand + receipt.qty;
  const entry: LedgerEntry = {
    seq,
    kind: "received",
    receiptId: receipt.id,
    delta: receipt.qty,
    onHandAfter: onHand,
    note: `Received ${receipt.qty} from ${receipt.from}`,
  };
  return {
    outcome: "applied",
    entry,
    state: {
      ...state,
      onHand,
      naiveOnHand,
      appliedKeys: [...state.appliedKeys, key],
      ledger: [...state.ledger, entry],
    },
  };
}

/**
 * Two deliveries of the same receipt arriving together. They are serialised
 * on the receipt key (as a unique constraint would), so the second one sees
 * the first one's key and is ignored.
 */
export function applyConcurrently(state: InventoryState, receipts: readonly Receipt[]) {
  let current = state;
  const outcomes: ApplyOutcome[] = [];
  for (const r of receipts) {
    const res = applyReceipt(current, r);
    current = res.state;
    outcomes.push(res.outcome);
  }
  return { state: current, outcomes };
}

/* Sample data — fictional. */
export const SAMPLE_SKU = "PAP-A4-80";
export const SAMPLE_SKU_DESCRIPTION = "Archival paper, ream";
export const SAMPLE_OPENING_QTY = 40;

export const SAMPLE_RECEIPTS = {
  first: { id: "GRN-2207", sku: SAMPLE_SKU, qty: 24, from: "Sample Supplier Co." },
  second: { id: "GRN-2208", sku: SAMPLE_SKU, qty: 10, from: "Sample Supplier Co." },
} as const satisfies Record<string, Receipt>;

export function sampleInventory(): InventoryState {
  return createInventory(SAMPLE_SKU, SAMPLE_SKU_DESCRIPTION, SAMPLE_OPENING_QTY);
}
