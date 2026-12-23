import type { InvoiceDocument, RuleId, SourceField } from "@/lib/invoice";
import { formatPeso } from "@/lib/money";
import { FIELD_TEXT, NEXT_TEXT, RULE_TEXT, type DemoEvent, type NextStep } from "./invoice-state";
import styles from "./InvoiceDemo.module.css";

interface Props {
  id: string;
  open: boolean;
  selected: DemoEvent | null;
  doc: InvoiceDocument;
  onSelectNone: () => void;
}

const FIELDS: SourceField[] = ["invoiceId", "lineItems", "printedTotal"];
const RULES: RuleId[] = ["unique-id", "line-arithmetic", "total-matches"];
const NEXTS: Extract<NextStep, "hold" | "approve" | "review">[] = ["hold", "approve", "review"];

/* Row centres in a 0–300 viewBox spanning three equal rows. */
const ROW_Y = [50, 150, 250];

function fieldValue(field: SourceField, doc: InvoiceDocument): string {
  if (field === "invoiceId") return doc.id;
  if (field === "printedTotal") return formatPeso(doc.printedTotal);
  return doc.lines.map((l) => `${l.qty} × ${formatPeso(l.unitPrice)}`).join(" + ");
}

/**
 * "Show the engineering": a synchronized Source field → Rule → Next step
 * diagram. Selecting an event in the history highlights its path here and the
 * matching field on the sheet. State is shown with text and borders.
 */
export function EngineeringView({ id, open, selected, doc, onSelectNone }: Props) {
  const field = selected?.field ?? null;
  const rule = selected?.rule ?? null;
  const next = selected?.next ?? null;
  const nextRow = next && next !== "reject" && next !== "check-total" ? NEXTS.indexOf(next) : -1;
  const fieldRow = field ? FIELDS.indexOf(field) : -1;
  const ruleRow = rule ? RULES.indexOf(rule) : -1;

  return (
    <div id={id} className={styles.engineering} hidden={!open} role="region" aria-labelledby={`${id}-title`} data-part="engineering">
      <div className={styles.engHead}>
        <h3 id={`${id}-title`} className={styles.engTitle}>
          The engineering behind this demo
        </h3>
        <p className={styles.engSelected} aria-live="polite">
          {selected ? (
            <>
              <span className="label">Selected event</span> {selected.run > 0 ? `Run ${selected.run} · ` : ""}
              {selected.text}
            </>
          ) : (
            <>
              <span className="label">No event selected</span> Run validation, then choose an event in the history.
            </>
          )}
        </p>
        {selected ? (
          <button type="button" className={styles.linkButton} onClick={onSelectNone}>
            Clear selection
          </button>
        ) : null}
      </div>

      {/*
        One grid: 5 columns (node, connector, node, connector, node) and a head
        row plus three equal 1fr rows, so connectors can use fixed row centres.
        DOM order is column by column for screen readers.
      */}
      <div className={styles.diagram} data-testid="engineering-diagram" data-has-selection={selected ? "true" : "false"}>
        <p className={styles.colHead} data-col="1">
          Source field
        </p>
        {FIELDS.map((f, i) => (
          <div
            key={f}
            className={styles.node}
            data-col="1"
            data-row={i + 2}
            data-active={field === f ? "true" : undefined}
            data-node={f}
          >
            <span className={styles.nodeName}>
              {FIELD_TEXT[f]}
              {field === f ? <span className={styles.nodeTag}>Selected</span> : null}
            </span>
            <span className={`${styles.nodeDetail} tnum`}>{fieldValue(f, doc)}</span>
          </div>
        ))}
        <Connector
          col={2}
          from={fieldRow}
          to={ruleRow}
          pairs={[
            [0, 0],
            [1, 1],
            [2, 2],
          ]}
        />
        <p className={styles.colHead} data-col="3">
          Rule
        </p>
        {RULES.map((r, i) => (
          <div
            key={r}
            className={styles.node}
            data-col="3"
            data-row={i + 2}
            data-active={rule === r ? "true" : undefined}
            data-node={r}
          >
            <span className={styles.nodeName}>
              {RULE_TEXT[r].name}
              {rule === r ? <span className={styles.nodeTag}>Applied</span> : null}
            </span>
            <span className={styles.nodeDetail}>{RULE_TEXT[r].detail}</span>
          </div>
        ))}
        <Connector
          col={4}
          from={ruleRow}
          to={nextRow}
          pairs={[
            [0, 0],
            [0, 1],
            [2, 1],
            [2, 2],
          ]}
        />
        <p className={styles.colHead} data-col="5">
          Next step
        </p>
        {NEXTS.map((n, i) => (
          <div
            key={n}
            className={styles.node}
            data-col="5"
            data-row={i + 2}
            data-active={next === n ? "true" : undefined}
            data-node={n}
          >
            <span className={styles.nodeName}>
              {NEXT_TEXT[n].name}
              {next === n ? <span className={styles.nodeTag}>Taken</span> : null}
            </span>
            <span className={styles.nodeDetail}>{NEXT_TEXT[n].detail}</span>
          </div>
        ))}
      </div>
      {next === "check-total" || next === "reject" ? (
        <p className={styles.nodeNote}>
          <strong>Next · {NEXT_TEXT[next].name}:</strong> {NEXT_TEXT[next].detail}
        </p>
      ) : null}

      <div className={styles.engNotes}>
        <div>
          <h4 className="label">What is sample data</h4>
          <p>
            The six fields on the sheet — ID, supplier, bill-to, issue date, line items and printed total — are preset
            extraction results. No OCR or language model runs in this demo.
          </p>
        </div>
        <div>
          <h4 className="label">What actually runs</h4>
          <p>
            Line arithmetic, the total comparison and the duplicate-ID lookup against a three-entry sample register
            execute in your browser every time you press Run validation.
          </p>
        </div>
        <div>
          <h4 className="label">What is simulated</h4>
          <p>Approval, the review queue and payment. Nothing leaves this page.</p>
        </div>
        <div>
          <h4 className="label">Design tradeoff</h4>
          <p>
            An uncertain amount pauses the flow instead of being fixed automatically. A paused invoice costs a
            reviewer a minute; a wrong amount that flows on costs a refund, a reconciliation and some trust.
          </p>
        </div>
      </div>
      <p className={styles.disclaimer}>
        Illustrative architecture for this demo only. It is not a description of any employer’s or client’s system.
      </p>
    </div>
  );
}

function Connector({ col, from, to, pairs }: { col: number; from: number; to: number; pairs: [number, number][] }) {
  return (
    <svg className={styles.connector} data-col={col} viewBox="0 0 40 300" preserveAspectRatio="none" aria-hidden="true">
      {pairs.map(([a, b]) => {
        const active = a === from && b === to;
        return (
          <path
            key={`${a}-${b}`}
            d={`M0 ${ROW_Y[a]} C 20 ${ROW_Y[a]}, 20 ${ROW_Y[b]}, 40 ${ROW_Y[b]}`}
            className={active ? styles.edgeActive : styles.edge}
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        );
      })}
    </svg>
  );
}
