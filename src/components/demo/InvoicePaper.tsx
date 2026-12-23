import { lineAmount, formatIsoDate, expectedTotal, type InvoiceDocument, type SourceField, type ValidationResult } from "@/lib/invoice";
import { formatPeso } from "@/lib/money";
import styles from "./InvoiceDemo.module.css";

interface Props {
  doc: InvoiceDocument;
  result: ValidationResult | null;
  dirty: boolean;
  rejected: boolean;
  selectedField: SourceField | null;
  /** Marks this sheet as the landing target of the scroll scene. */
  sceneTarget?: boolean;
  /** Prefix for ids on source fields, so "View highlighted …" links can reach them. */
  fieldIdPrefix?: string;
}

/**
 * The sample invoice as crisp, selectable HTML. Source fields carry visible
 * state text ("Needs review", "Duplicate ID", "Selected"), never colour alone.
 */
export function InvoicePaper({ doc, result, dirty, rejected, selectedField, sceneTarget, fieldIdPrefix }: Props) {
  const fieldId = (f: SourceField) => (fieldIdPrefix ? `${fieldIdPrefix}-${f}` : undefined);
  const showResult = result !== null && !dirty;
  const totalFail = showResult && !result.total.pass;
  const idFail = showResult && !result.duplicate.pass;

  return (
    <div className={styles.paperWrap}>
      {sceneTarget ? <span className={styles.marks} aria-hidden="true" data-scene-marks="" /> : null}
      <article
        className={styles.paper}
        aria-label="Sample invoice (fictitious document)"
        data-scene-paper={sceneTarget ? "" : undefined}
        data-rejected={rejected ? "true" : undefined}
      >
        <div className={styles.paperInner}>
          <header className={styles.paperHead}>
            <p className={styles.docType}>Sample invoice</p>
            <div
              id={fieldId("invoiceId")}
              tabIndex={fieldIdPrefix ? -1 : undefined}
              className={styles.field}
              data-field="invoiceId"
              data-state={idFail ? "hold" : undefined}
              data-selected={selectedField === "invoiceId" ? "true" : undefined}
            >
              <span className={styles.fieldLabel}>Invoice ID</span>
              <span className={`${styles.fieldValue} tnum`}>{doc.id}</span>
              {idFail ? <span className={styles.flag}>Duplicate ID</span> : null}
              {selectedField === "invoiceId" ? <span className={styles.selTag}>Selected source</span> : null}
            </div>
          </header>

          <dl className={styles.meta}>
            <div>
              <dt>From</dt>
              <dd>{doc.supplier}</dd>
            </div>
            <div>
              <dt>Bill to</dt>
              <dd>{doc.billTo}</dd>
            </div>
            <div>
              <dt>Issued</dt>
              <dd className="tnum">{formatIsoDate(doc.issued)}</dd>
            </div>
          </dl>

          <div
            className={`${styles.field} ${styles.linesField}`}
            data-field="lineItems"
            data-selected={selectedField === "lineItems" ? "true" : undefined}
          >
            <table className={styles.lines}>
              <caption className="visually-hidden">Line items</caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Amount</th>
                </tr>
              </thead>
              <tbody>
                {doc.lines.map((line) => (
                  <tr key={line.id}>
                    <td>
                      <span className={styles.item}>{line.description}</span>
                      <span className={`${styles.calc} tnum`}>
                        {line.qty} × {formatPeso(line.unitPrice)}
                      </span>
                    </td>
                    <td className="tnum">{formatPeso(lineAmount(line))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {selectedField === "lineItems" ? <span className={styles.selTag}>Selected source</span> : null}
          </div>

          <div
            id={fieldId("printedTotal")}
            tabIndex={fieldIdPrefix ? -1 : undefined}
            className={`${styles.field} ${styles.totalRow}`}
            data-field="printedTotal"
            data-state={totalFail ? "warn" : undefined}
            data-selected={selectedField === "printedTotal" ? "true" : undefined}
          >
            <span className={styles.totalLabel}>Printed total</span>
            <span className={`${styles.totalValue} tnum`} data-testid="printed-total">
              {formatPeso(doc.printedTotal)}
            </span>
            {totalFail ? <span className={styles.flag}>Needs review</span> : null}
            {selectedField === "printedTotal" ? <span className={styles.selTag}>Selected source</span> : null}
          </div>
          {totalFail ? (
            <p className={`${styles.lineSum} tnum`}>Lines add up to {formatPeso(expectedTotal(doc.lines))}</p>
          ) : null}

          <footer className={styles.paperFoot}>Fictitious document · sample data · prices include VAT</footer>
        </div>
      </article>
    </div>
  );
}
