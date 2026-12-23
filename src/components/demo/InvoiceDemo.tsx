"use client";

import { useId, useReducer, useState, type FormEvent } from "react";
import { AlertIcon, ArrowUp, CheckIcon, HoldIcon } from "@/components/icons";
import { formatPeso, parsePeso } from "@/lib/money";
import { formatIsoDate, SAMPLE_REGISTER } from "@/lib/invoice";
import { EngineeringView } from "./EngineeringView";
import { InvoicePaper } from "./InvoicePaper";
import {
  CORRECT_TOTAL,
  DUPLICATE_INVOICE_ID,
  MISPRINTED_TOTAL,
  NEW_INVOICE_ID,
  demoReducer,
  documentFor,
  initialDemoState,
  type DemoEvent,
} from "./invoice-state";
import styles from "./InvoiceDemo.module.css";

interface Props {
  /** Section id / anchor. The home page uses "demo". */
  id?: string;
  label?: string;
  /** The home instance is the landing target of the scroll scene. */
  sceneTarget?: boolean;
}

export function InvoiceDemo({ id = "demo", label = "02 / The test", sceneTarget = false }: Props) {
  const [state, dispatch] = useReducer(demoReducer, initialDemoState);
  const [engineeringOpen, setEngineeringOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);
  const uid = useId();
  const engineeringId = `${uid}-engineering`;
  const historyId = `${uid}-history`;
  const correctionId = `${uid}-correction`;
  const fieldPrefix = `${uid}-src`;

  const doc = documentFor(state);
  const selected = state.events.find((e) => e.id === state.selectedEventId) ?? null;
  const result = state.dirty ? null : state.result;
  const needsCorrection = result !== null && !result.total.pass && !state.rejected;
  const duplicateHold = result !== null && !result.duplicate.pass && !state.rejected;

  const submitCorrection = (e: FormEvent) => {
    e.preventDefault();
    const value = parsePeso(draft === "" ? String(state.printedTotal) : draft);
    if (value === null) {
      setDraftError("Enter a whole peso amount, like 4,500.");
      return;
    }
    setDraftError(null);
    setDraft("");
    dispatch({ type: "correctTotal", value });
  };

  return (
    <section id={id} className={styles.demo} aria-labelledby={`${id}-title`} data-demo="invoice">
      <div className="container">
      {/*
        The intro, sheet and controls share one row. The intro is sticky only
        within this row, so it releases before the engineering view below.
      */}
      <div className={`grid ${styles.grid}`} data-part="row">
        <header className={styles.intro} data-part="intro">
          <p className="label">{label}</p>
          <h2 id={`${id}-title`} className={`h2 ${styles.title}`} tabIndex={-1}>
            What if the invoice is wrong?
          </h2>
          <p className={styles.badge}>Interactive reconstruction · Sample data</p>
          <p className={styles.context}>
            A fictional invoice goes through the three plates: read the fields, check them, route the result. Break
            it, then fix it. The checks really run, here in your browser; nothing is uploaded, sent or paid.
          </p>
          <ol className={styles.howto}>
            <li>Run validation on the clean sheet.</li>
            <li>Change the printed total to {formatPeso(MISPRINTED_TOTAL)} and run it again.</li>
            <li>Correct the value as a reviewer would.</li>
            <li>Reuse an invoice ID that was already processed.</li>
          </ol>
        </header>

        <div className={styles.paperCol} data-part="paper">
          <InvoicePaper
            doc={doc}
            result={state.result}
            dirty={state.dirty}
            rejected={state.rejected}
            selectedField={selected?.field ?? null}
            sceneTarget={sceneTarget}
            fieldIdPrefix={fieldPrefix}
          />
        </div>

        <div className={styles.controls} data-part="controls">
          <fieldset className={styles.choice}>
            <legend>Printed total</legend>
            <div className={styles.segments}>
              {[CORRECT_TOTAL, MISPRINTED_TOTAL].map((v) => (
                <label key={v} className={styles.segment}>
                  <input
                    type="radio"
                    name={`${uid}-total`}
                    value={v}
                    checked={state.printedTotal === v}
                    onChange={() => dispatch({ type: "setTotal", value: v })}
                  />
                  <span className="tnum">{formatPeso(v)}</span>
                </label>
              ))}
            </div>
            {state.printedTotal !== CORRECT_TOTAL && state.printedTotal !== MISPRINTED_TOTAL ? (
              <p className={styles.hint}>Corrected value on the sheet: {formatPeso(state.printedTotal)}</p>
            ) : null}
          </fieldset>

          <fieldset className={styles.choice}>
            <legend>Invoice ID</legend>
            <div className={styles.segments}>
              <label className={styles.segment}>
                <input
                  type="radio"
                  name={`${uid}-id`}
                  value={NEW_INVOICE_ID}
                  checked={state.invoiceId === NEW_INVOICE_ID}
                  onChange={() => dispatch({ type: "setId", value: NEW_INVOICE_ID })}
                />
                <span>
                  {NEW_INVOICE_ID} <small>new</small>
                </span>
              </label>
              <label className={styles.segment}>
                <input
                  type="radio"
                  name={`${uid}-id`}
                  value={DUPLICATE_INVOICE_ID}
                  checked={state.invoiceId === DUPLICATE_INVOICE_ID}
                  onChange={() => dispatch({ type: "setId", value: DUPLICATE_INVOICE_ID })}
                />
                <span>
                  {DUPLICATE_INVOICE_ID} <small>seen</small>
                </span>
              </label>
            </div>
            <p className={styles.hint}>
              Already processed: {SAMPLE_REGISTER.map((r) => r.id).join(", ")}.
            </p>
          </fieldset>

          <div className={styles.actions}>
            <button type="button" className="button button--primary" onClick={() => dispatch({ type: "run" })} data-action="run">
              Run validation
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                setDraft("");
                setDraftError(null);
                dispatch({ type: "reset" });
              }}
              data-action="reset"
            >
              Reset
            </button>
          </div>

          <div className={styles.result} data-route={state.rejected ? "reject" : result?.route ?? "none"} role="status" aria-live="polite" aria-atomic="true" data-testid="invoice-status">
            <StatusBody state={state} />
          </div>

          {/* Small screens: the flagged field is far above, so offer a way back to it. */}
          {result && !state.rejected && (!result.total.pass || !result.duplicate.pass) ? (
            <p className={styles.toSource}>
              {!result.duplicate.pass ? (
                <a href={`#${fieldPrefix}-invoiceId`} data-action="view-source">
                  View highlighted ID <ArrowUp size={14} />
                </a>
              ) : null}
              {!result.total.pass ? (
                <a href={`#${fieldPrefix}-printedTotal`} data-action="view-source">
                  View highlighted total <ArrowUp size={14} />
                </a>
              ) : null}
            </p>
          ) : null}

          {needsCorrection ? (
            <form className={styles.review} onSubmit={submitCorrection} noValidate>
              <p className={styles.reviewTitle}>Reviewer correction</p>
              <label htmlFor={correctionId} className={styles.reviewLabel}>
                Corrected printed total (₱)
              </label>
              <div className={styles.reviewRow}>
                <input
                  id={correctionId}
                  className={`${styles.input} tnum`}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={String(state.printedTotal)}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  aria-describedby={`${correctionId}-hint${draftError ? ` ${correctionId}-error` : ""}`}
                  aria-invalid={draftError ? true : undefined}
                />
                <button type="submit" className="button button--accent" data-action="apply-correction">
                  Apply and rerun
                </button>
              </div>
              <p id={`${correctionId}-hint`} className={styles.hint}>
                The lines add up to {formatPeso(state.result?.total.expected ?? CORRECT_TOTAL)}.{" "}
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={() => {
                    setDraft(String(state.result?.total.expected ?? CORRECT_TOTAL));
                    setDraftError(null);
                  }}
                >
                  Use that value
                </button>
              </p>
              {draftError ? (
                <p id={`${correctionId}-error`} className={styles.error}>
                  {draftError}
                </p>
              ) : null}
            </form>
          ) : null}

          {duplicateHold ? (
            <div className={styles.review}>
              <p className={styles.reviewTitle}>Duplicate hold</p>
              <p className={styles.hint}>
                {state.invoiceId} was processed on{" "}
                {formatIsoDate(state.result?.duplicate.duplicateOf?.processedOn ?? "2026-11-12")}. Is this the same
                invoice?
              </p>
              <div className={styles.reviewRow}>
                <button type="button" className="button button--small" onClick={() => dispatch({ type: "rejectDuplicate" })} data-action="reject">
                  Same invoice: reject it
                </button>
                <button type="button" className="button button--small" onClick={() => dispatch({ type: "useNewId" })} data-action="use-new-id">
                  Different invoice: use {NEW_INVOICE_ID}
                </button>
              </div>
            </div>
          ) : null}

          <div className={styles.history}>
            <h3 className="label" id={historyId}>
              Event history
            </h3>
            {state.events.length === 0 ? (
              <p className={styles.empty}>No events yet. Run validation to start.</p>
            ) : (
              <ol className={styles.events} aria-labelledby={historyId} data-testid="event-history">
                {[...state.events]
                  .reverse()
                  .slice(0, 10)
                  .map((e) => (
                    <li key={e.id}>
                      <EventButton
                        event={e}
                        selected={state.selectedEventId === e.id}
                        onSelect={() => dispatch({ type: "select", id: e.id })}
                      />
                    </li>
                  ))}
              </ol>
            )}
            {state.events.length > 10 ? (
              <p className={styles.empty}>Showing the latest 10 of {state.events.length} events.</p>
            ) : null}
          </div>

          <button
            type="button"
            className={`button ${styles.engToggle}`}
            aria-expanded={engineeringOpen}
            aria-controls={engineeringId}
            onClick={() => setEngineeringOpen((o) => !o)}
            data-action="engineering"
          >
            {engineeringOpen ? "Hide the engineering" : "Show the engineering"}
          </button>
        </div>
      </div>

      <EngineeringView
        id={engineeringId}
        open={engineeringOpen}
        selected={selected}
        doc={doc}
        onSelectNone={() => dispatch({ type: "select", id: null })}
      />
      </div>
    </section>
  );
}

function StatusBody({ state }: { state: ReturnType<typeof demoReducer> }) {
  if (state.rejected) {
    return (
      <>
        <p className={styles.statusLabel}>
          <HoldIcon size={16} /> Rejected as duplicate
        </p>
        <p>
          {state.invoiceId} matches an invoice already processed. Nothing moves downstream and nothing is paid
          twice.
        </p>
      </>
    );
  }
  if (state.dirty || !state.result) {
    return (
      <>
        <p className={styles.statusLabel}>{state.dirty ? "Sheet edited" : "Not validated yet"}</p>
        <p>
          {state.dirty
            ? "Run validation to check the sheet as it is now."
            : "Run validation to send the sheet through the checks."}
        </p>
      </>
    );
  }
  const r = state.result;
  const Icon = r.route === "approve" ? CheckIcon : r.route === "review" ? AlertIcon : HoldIcon;
  return (
    <>
      <p className={styles.statusLabel}>
        <Icon size={16} />
        <span className="visually-hidden">Run {state.runCount}: </span>
        {r.label}
      </p>
      {r.route === "approve" ? (
        <p className="tnum">
          Printed {formatPeso(r.total.printed)} · expected {formatPeso(r.total.expected)} · ID {r.duplicate.invoiceId}{" "}
          not seen before
        </p>
      ) : (
        <ul className={styles.reasons}>
          {r.reasons.map((reason) => (
            <li key={reason} className="tnum">
              {reason}
            </li>
          ))}
        </ul>
      )}
      <p className={styles.next}>{r.nextStep}</p>
    </>
  );
}

const STATUS_GLYPH: Record<DemoEvent["status"], string> = { pass: "✓", fail: "!", info: "·" };
const STATUS_TEXT: Record<DemoEvent["status"], string> = { pass: "Passed", fail: "Failed", info: "Note" };

function EventButton({ event, selected, onSelect }: { event: DemoEvent; selected: boolean; onSelect: () => void }) {
  return (
    <button type="button" className={styles.event} aria-pressed={selected} onClick={onSelect} data-status={event.status}>
      <span className={styles.evGlyph} aria-hidden="true">
        {STATUS_GLYPH[event.status]}
      </span>
      <span className="visually-hidden">{STATUS_TEXT[event.status]}: </span>
      <span className={styles.evRun}>{event.run > 0 ? `Run ${event.run}` : "Edit"}</span>
      <span className={styles.evText}>{event.text}</span>
    </button>
  );
}
