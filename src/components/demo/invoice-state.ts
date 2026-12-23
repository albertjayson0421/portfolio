/**
 * State for the invoice reconstruction. Pure reducer; the checks themselves
 * live in src/lib/invoice.ts and run on every "Run validation".
 */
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
  type InvoiceDocument,
  type Route,
  type RuleId,
  type SourceField,
  type ValidationResult,
} from "@/lib/invoice";
import { formatPeso } from "@/lib/money";

export type EventKind = "read" | "check" | "route" | "edit" | "correction" | "reject" | "reset";
export type NextStep = Route | "reject" | "check-total";

export interface DemoEvent {
  id: string;
  run: number;
  kind: EventKind;
  status: "pass" | "fail" | "info";
  text: string;
  field?: SourceField;
  rule?: RuleId;
  next?: NextStep;
}

export interface DemoState {
  printedTotal: number;
  invoiceId: string;
  result: ValidationResult | null;
  /** The visitor changed the sheet since the last run. */
  dirty: boolean;
  rejected: boolean;
  runCount: number;
  seq: number;
  events: DemoEvent[];
  selectedEventId: string | null;
}

export type DemoAction =
  | { type: "setTotal"; value: number }
  | { type: "setId"; value: string }
  | { type: "run" }
  | { type: "correctTotal"; value: number }
  | { type: "useNewId" }
  | { type: "rejectDuplicate" }
  | { type: "select"; id: string | null }
  | { type: "reset" };

export const initialDemoState: DemoState = {
  printedTotal: CORRECT_TOTAL,
  invoiceId: NEW_INVOICE_ID,
  result: null,
  dirty: false,
  rejected: false,
  runCount: 0,
  seq: 0,
  events: [],
  selectedEventId: null,
};

export function documentFor(state: Pick<DemoState, "printedTotal" | "invoiceId">): InvoiceDocument {
  return makeSampleInvoice({ id: state.invoiceId, printedTotal: state.printedTotal });
}

function push(state: DemoState, events: Omit<DemoEvent, "id">[]): Pick<DemoState, "events" | "seq"> {
  let seq = state.seq;
  const added = events.map((e) => ({ ...e, id: `e${++seq}` }));
  return { events: [...state.events, ...added], seq };
}

function runChecks(state: DemoState): DemoState {
  const doc = documentFor(state);
  const result = validateInvoice(doc, SAMPLE_REGISTER);
  const run = state.runCount + 1;
  const lines = expectedTotal(doc.lines);
  const { total, duplicate } = result;

  const events: Omit<DemoEvent, "id">[] = [
    {
      run,
      kind: "read",
      status: "info",
      text: `Read 6 fields from the sample extraction · lines add up to ${formatPeso(lines)}`,
      field: "lineItems",
      rule: "line-arithmetic",
      next: "check-total",
    },
    {
      run,
      kind: "check",
      status: total.pass ? "pass" : "fail",
      text: total.pass
        ? `Total check · printed ${formatPeso(total.printed)} matches the lines`
        : `Total check · printed ${formatPeso(total.printed)}, expected ${formatPeso(total.expected)} · difference ${formatPeso(Math.abs(total.difference))}`,
      field: "printedTotal",
      rule: "total-matches",
      next: total.pass ? "approve" : "review",
    },
    {
      run,
      kind: "check",
      status: duplicate.pass ? "pass" : "fail",
      text: duplicate.pass
        ? `ID check · ${duplicate.invoiceId} has not been processed before`
        : `ID check · ${duplicate.invoiceId} was already processed on ${formatIsoDate(duplicate.duplicateOf!.processedOn)}`,
      field: "invoiceId",
      rule: "unique-id",
      next: duplicate.pass ? "approve" : "hold",
    },
    {
      run,
      kind: "route",
      status: result.route === "approve" ? "pass" : "fail",
      text:
        result.route === "approve"
          ? "Route · ready to approve (simulated — nothing is sent)"
          : result.route === "review"
            ? "Route · paused and sent to review"
            : "Route · held before payment",
      field: result.route === "hold" ? "invoiceId" : "printedTotal",
      rule: result.route === "hold" ? "unique-id" : "total-matches",
      next: result.route,
    },
  ];

  const next = push(state, events);
  // Select the event that decided the route, so the engineering view and the
  // sheet point at the field that mattered.
  const deciding = [...next.events]
    .reverse()
    .find((e) => e.run === run && e.kind === "check" && e.status === "fail");
  const routeEvent = next.events[next.events.length - 1];
  return {
    ...state,
    ...next,
    result,
    dirty: false,
    rejected: false,
    runCount: run,
    selectedEventId: (deciding ?? routeEvent).id,
  };
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case "setTotal": {
      if (action.value === state.printedTotal) return state;
      const next = push(state, [
        {
          run: state.runCount,
          kind: "edit",
          status: "info",
          text: `Sheet edited · printed total set to ${formatPeso(action.value)}`,
          field: "printedTotal",
        },
      ]);
      return { ...state, ...next, printedTotal: action.value, dirty: true };
    }
    case "setId": {
      if (action.value === state.invoiceId) return state;
      const next = push(state, [
        {
          run: state.runCount,
          kind: "edit",
          status: "info",
          text: `Sheet edited · invoice ID set to ${action.value}`,
          field: "invoiceId",
        },
      ]);
      return { ...state, ...next, invoiceId: action.value, dirty: true };
    }
    case "run":
      return runChecks(state);
    case "correctTotal": {
      const next = push(state, [
        {
          run: state.runCount,
          kind: "correction",
          status: "info",
          text: `Reviewer correction · printed total ${formatPeso(state.printedTotal)} → ${formatPeso(action.value)}`,
          field: "printedTotal",
          rule: "total-matches",
        },
      ]);
      return runChecks({ ...state, ...next, printedTotal: action.value });
    }
    case "useNewId": {
      const next = push(state, [
        {
          run: state.runCount,
          kind: "correction",
          status: "info",
          text: `Reviewer correction · ID ${state.invoiceId} → ${NEW_INVOICE_ID} (a different invoice)`,
          field: "invoiceId",
          rule: "unique-id",
        },
      ]);
      return runChecks({ ...state, ...next, invoiceId: NEW_INVOICE_ID });
    }
    case "rejectDuplicate": {
      const next = push(state, [
        {
          run: state.runCount,
          kind: "reject",
          status: "info",
          text: `Rejected as a duplicate of ${state.invoiceId} · nothing is paid twice`,
          field: "invoiceId",
          rule: "unique-id",
          next: "reject",
        },
      ]);
      return { ...state, ...next, rejected: true, selectedEventId: next.events[next.events.length - 1].id };
    }
    case "select":
      return { ...state, selectedEventId: action.id };
    case "reset":
      return { ...initialDemoState };
    default:
      return state;
  }
}

export { CORRECT_TOTAL, MISPRINTED_TOTAL, NEW_INVOICE_ID, DUPLICATE_INVOICE_ID };

export const RULE_TEXT: Record<RuleId, { name: string; detail: string }> = {
  "line-arithmetic": {
    name: "Line arithmetic",
    detail: "Each line is quantity × unit price; the expected total is their sum.",
  },
  "total-matches": {
    name: "Total matches",
    detail: "The printed total must equal the expected total, to the peso.",
  },
  "unique-id": {
    name: "Unique ID",
    detail: "The invoice ID must not already be in the processed register.",
  },
};

export const FIELD_TEXT: Record<SourceField, string> = {
  invoiceId: "Invoice ID",
  lineItems: "Line items",
  printedTotal: "Printed total",
};

export const NEXT_TEXT: Record<NextStep, { name: string; detail: string }> = {
  approve: { name: "Approve", detail: "Continue to approval. Simulated: nothing is sent." },
  review: { name: "Review", detail: "Pause the workflow and ask a person to check the amount." },
  hold: { name: "Hold", detail: "Stop before payment until a person confirms it is not a repeat." },
  reject: { name: "Reject", detail: "Close it as a duplicate. Nothing moves downstream." },
  "check-total": { name: "Total check", detail: "The expected total feeds the total comparison." },
};
