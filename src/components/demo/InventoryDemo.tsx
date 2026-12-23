"use client";

import { useState } from "react";
import {
  SAMPLE_RECEIPTS,
  applyConcurrently,
  applyReceipt,
  sampleInventory,
  type InventoryState,
  type Receipt,
} from "@/lib/inventory";
import styles from "./Demos.module.css";
import { useScrollRegion } from "./useScrollRegion";

interface Feedback {
  tone: "ok" | "warn" | "info";
  text: string;
}

/**
 * Inventory reconstruction: deliver a goods receipt, deliver it again, and
 * watch the ledger refuse the second increase.
 */
export function InventoryDemo({ id = "try" }: { id?: string }) {
  const [state, setState] = useState<InventoryState>(sampleInventory);
  const ledger = useScrollRegion<HTMLDivElement>();
  const [feedback, setFeedback] = useState<Feedback>({
    tone: "info",
    text: "Opening balance: 40 reams. Deliver the receipt to begin.",
  });

  const deliver = (receipt: Receipt, label: string) => {
    const res = applyReceipt(state, receipt);
    setState(res.state);
    setFeedback(
      res.outcome === "applied"
        ? { tone: "ok", text: `${label}: ${receipt.id} applied, +${receipt.qty}. On hand ${res.state.onHand}.` }
        : {
            tone: "warn",
            text: `${label}: ${receipt.id} was already applied. Ignored — on hand stays ${res.state.onHand}.`,
          },
    );
  };

  const deliverTwiceAtOnce = () => {
    const { state: next, outcomes } = applyConcurrently(state, [SAMPLE_RECEIPTS.first, SAMPLE_RECEIPTS.first]);
    setState(next);
    const applied = outcomes.filter((o) => o === "applied").length;
    setFeedback({
      tone: applied ? "ok" : "warn",
      text: `Two deliveries of ${SAMPLE_RECEIPTS.first.id} arrived together: ${applied} applied, ${
        outcomes.length - applied
      } ignored. On hand ${next.onHand}.`,
    });
  };

  const reset = () => {
    setState(sampleInventory());
    setFeedback({ tone: "info", text: "Reset. Opening balance: 40 reams." });
  };

  const firstApplied = state.appliedKeys.includes(SAMPLE_RECEIPTS.first.id);
  const last = state.ledger[state.ledger.length - 1];

  return (
    <section id={id} className={styles.demo} aria-labelledby={`${id}-title`} data-demo="inventory">
      <header className={styles.head}>
        <p className={styles.badge}>Interactive reconstruction · Sample data</p>
        <h2 id={`${id}-title`} className={styles.title}>
          The same receipt, twice
        </h2>
        <p className={styles.lede}>
          A goods receipt for {SAMPLE_RECEIPTS.first.qty} reams arrives, then arrives again — a retry, a resend, two
          workers at once. The sample ledger keys each receipt by its number, so stock rises once. The ledger logic runs
          in your browser.
        </p>
      </header>

      <div className={styles.invGrid} data-part="grid">
        <div className={styles.stock}>
          <p className="label">
            {state.sku} · {state.description}
          </p>
          <p className={`${styles.onHand} tnum`} data-testid="on-hand">
            {state.onHand}
            <span>on hand</span>
          </p>
          {/* The same label as the ledger row it refers to, so figure and row read as one result. */}
          <p className={styles.lastEvent} data-kind={last.kind} data-testid="last-event">
            {last.kind === "duplicate-ignored" ? (
              <>
                <span className={styles.ignored}>Ignored duplicate</span> Unchanged · ledger row {last.seq}
              </>
            ) : last.kind === "received" ? (
              <>
                <span className={styles.applied}>Received</span> +{last.delta} · ledger row {last.seq}
              </>
            ) : (
              <>Opening balance · ledger row 1</>
            )}
          </p>
          <div className={styles.invActions}>
            <button
              type="button"
              className="button button--primary"
              onClick={() => deliver(SAMPLE_RECEIPTS.first, "Delivery")}
              data-action="deliver"
            >
              {firstApplied ? `Deliver ${SAMPLE_RECEIPTS.first.id} again` : `Deliver ${SAMPLE_RECEIPTS.first.id} (+${SAMPLE_RECEIPTS.first.qty})`}
            </button>
            <button type="button" className="button" onClick={deliverTwiceAtOnce} data-action="deliver-twice">
              Two at once
            </button>
            <button
              type="button"
              className="button"
              onClick={() => deliver(SAMPLE_RECEIPTS.second, "Delivery")}
              data-action="deliver-other"
            >
              Deliver {SAMPLE_RECEIPTS.second.id} (+{SAMPLE_RECEIPTS.second.qty})
            </button>
            <button type="button" className="button" onClick={reset} data-action="reset">
              Reset
            </button>
          </div>
          <p className={styles.feedback} data-tone={feedback.tone} role="status" aria-live="polite" data-testid="inventory-status">
            {feedback.text}
          </p>
          <p className={`${styles.naive} tnum`}>
            For comparison, a counter without receipt keys would read{" "}
            <strong data-testid="naive-on-hand">{state.naiveOnHand}</strong>
            {state.naiveOnHand !== state.onHand ? <> (off by {state.naiveOnHand - state.onHand}).</> : "."}
          </p>
        </div>

        <div {...ledger} className={styles.ledgerWrap} role="region" aria-labelledby={`${id}-ledger`}>
          <table className={styles.table}>
            <caption id={`${id}-ledger`} className={styles.caption}>
              Stock ledger (sample)
            </caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Receipt</th>
                <th scope="col">Change</th>
                <th scope="col">On hand</th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              {state.ledger.map((e) => (
                <tr key={e.seq} data-kind={e.kind} data-latest={e.seq === last.seq && state.ledger.length > 1 ? "true" : undefined}>
                  <td className="tnum">
                    {e.seq}
                    {e.seq === last.seq && state.ledger.length > 1 ? <span className={styles.latest}>Latest</span> : null}
                  </td>
                  <td className={styles.receipt}>{e.receiptId ?? "—"}</td>
                  <td className="tnum">{e.kind === "opening" ? "—" : e.delta > 0 ? `+${e.delta}` : "0"}</td>
                  <td className="tnum">{e.onHandAfter}</td>
                  <td>
                    {e.kind === "duplicate-ignored" ? <span className={styles.ignored}>Ignored duplicate</span> : null}{" "}
                    {e.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={styles.small}>
            Applied receipt keys: {state.appliedKeys.length ? state.appliedKeys.join(", ") : "none yet"}. Illustrative
            only — not the schema of any employer’s or client’s system.
          </p>
        </div>
      </div>
    </section>
  );
}
