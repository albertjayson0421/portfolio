import type { CSSProperties } from "react";
import type { Project } from "@/content/projects";
import styles from "./StoryOutcome.module.css";

/**
 * The case-study opening's figures, composed differently per story but from
 * one family: paper/validation, passage/evidence, receipt/ledger, approval
 * gate, layered load. Same verified numbers as the résumé, never combined.
 */
export function StoryOutcome({ project }: { project: Project }) {
  const [a, b] = project.outcomeFacts;
  const source = `${project.employer.name} · ${project.employer.period}`;

  switch (project.motif) {
    case "validation":
      return (
        <div className={`${styles.card} ${styles.validation}`} data-motif="validation">
          <p className={styles.kicker}>Fields checked</p>
          <dl className={styles.fields}>
            {project.outcomeFacts.map((f) => (
              <div key={f.label} className={styles.field}>
                <dt>{f.label}</dt>
                <dd className="tnum">{f.value}</dd>
                <span className={styles.tick} aria-hidden="true" />
              </div>
            ))}
          </dl>
          <p className={styles.source}>From the record · {source}</p>
        </div>
      );
    case "evidence":
      return (
        <figure className={`${styles.card} ${styles.evidence}`} data-motif="evidence">
          <p className={styles.kicker}>Passage</p>
          <blockquote className={styles.passage}>
            {(project.outcomeQuote ?? `${a.label}: [[${a.value}]]. ${b.label}: [[${b.value}]].`)
              .split(/(\[\[[^\]]+\]\])/)
              .filter(Boolean)
              .map((part, i) =>
                part.startsWith("[[") ? (
                  <mark key={i} className="tnum">
                    {part.slice(2, -2)}
                  </mark>
                ) : (
                  <span key={i}>{part}</span>
                ),
              )}
          </blockquote>
          <figcaption className={styles.source}>Cited from the record · {source}</figcaption>
        </figure>
      );
    case "ledger":
      return (
        <div className={`${styles.card} ${styles.ledger}`} data-motif="ledger">
          <table className={styles.table}>
            <caption className={styles.kicker}>Ledger · from the record</caption>
            <tbody>
              {project.outcomeFacts.map((f, i) => (
                <tr key={f.label}>
                  <td className={`${styles.seq} tnum`}>{String(i + 1).padStart(2, "0")}</td>
                  <th scope="row">{f.label}</th>
                  <td className={`${styles.value} tnum`}>{f.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={styles.source}>{source}</p>
        </div>
      );
    case "gate":
      return (
        <div className={`${styles.card} ${styles.gate}`} data-motif="gate">
          <p className={styles.kicker}>Path · from the record</p>
          <ol className={styles.path}>
            <li>
              <span className={`${styles.big} tnum`}>{a.value}</span>
              <span>{a.label}</span>
            </li>
            <li className={styles.gateStep} aria-label="Approval gate">
              <span className={styles.gateMark} aria-hidden="true" />
              <span>Gate</span>
            </li>
            <li>
              <span className={`${styles.big} tnum`}>{b.value}</span>
              <span>{b.label}</span>
            </li>
          </ol>
          <p className={styles.source}>{source}</p>
        </div>
      );
    case "layers":
    default:
      return (
        <div className={`${styles.card} ${styles.layers}`} data-motif="layers">
          <p className={styles.kicker}>Load · from the record</p>
          <dl className={styles.stack}>
            {project.outcomeFacts.map((f, i) => (
              <div key={f.label} className={styles.layer} style={{ "--depth": i } as CSSProperties}>
                <dd className={`${styles.big} tnum`}>{f.value}</dd>
                <dt>{f.label}</dt>
              </div>
            ))}
          </dl>
          <p className={styles.source}>{source}</p>
        </div>
      );
  }
}
