"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { AlertIcon, CheckIcon } from "@/components/icons";
import {
  EVIDENCE_THRESHOLDS,
  SAMPLE_CORPUS,
  SAMPLE_QUESTIONS,
  highlightSegments,
  sampleIndex,
  search,
  type RetrievalResult,
} from "@/lib/retrieval";
import styles from "./Demos.module.css";
import { useScrollRegion } from "./useScrollRegion";

/**
 * Enterprise-search reconstruction: choose a question, see the passage the
 * answer comes from, and see the gate refuse when the evidence is thin.
 */
export function SearchDemo({ id = "try" }: { id?: string }) {
  const [query, setQuery] = useState<string>(SAMPLE_QUESTIONS[0].text);
  const [draft, setDraft] = useState("");
  const uid = useId();
  const ranking = useScrollRegion<HTMLDivElement>();
  const result: RetrievalResult = useMemo(() => search(sampleIndex(), query), [query]);

  const ask = (e: FormEvent) => {
    e.preventDefault();
    if (draft.trim()) setQuery(draft.trim());
  };

  return (
    <section id={id} className={styles.demo} aria-labelledby={`${id}-title`} data-demo="search">
      <header className={styles.head}>
        <p className={styles.badge}>Interactive reconstruction · Sample data</p>
        <h2 id={`${id}-title`} className={styles.title}>
          Ask the sample handbook
        </h2>
        <p className={styles.lede}>
          Twelve short passages from a fictional company handbook. Ranking (BM25) and the evidence gate run in your
          browser; no language model is called, and the answer is always a quoted passage.
        </p>
      </header>

      <div className={styles.searchGrid} data-part="grid">
        <div>
          <fieldset className={styles.questions}>
            <legend className="label">Choose a question</legend>
            {SAMPLE_QUESTIONS.map((q) => (
              <label key={q.id} className={styles.question}>
                <input
                  type="radio"
                  name={`${uid}-q`}
                  checked={query === q.text}
                  onChange={() => setQuery(q.text)}
                  data-question={q.id}
                />
                <span>{q.text}</span>
              </label>
            ))}
          </fieldset>
          <form className={styles.ask} onSubmit={ask}>
            <label htmlFor={`${uid}-own`} className="label">
              Or ask your own (searches the sample only)
            </label>
            <div className={styles.askRow}>
              <input
                id={`${uid}-own`}
                className={styles.input}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="e.g. Who approves system access?"
                autoComplete="off"
              />
              <button type="submit" className="button button--primary">
                Search
              </button>
            </div>
          </form>
        </div>

        <div className={styles.answer} role="status" aria-live="polite" aria-atomic="true" data-status={result.status} data-testid="search-status">
          <p className={styles.query}>
            <span className="label">Question</span> {result.query}
          </p>
          {result.status === "answered" && result.best ? (
            <>
              <p className={styles.verdict} data-tone="ok">
                <CheckIcon size={20} /> Answer found
              </p>
              <blockquote className={styles.passage} data-testid="search-passage">
                {highlightSegments(result.best.passage.text, result.terms).map((seg, i) =>
                  seg.hit ? <mark key={i}>{seg.text}</mark> : <span key={i}>{seg.text}</span>,
                )}
              </blockquote>
              <p className={styles.cite}>
                Source · {result.best.passage.docId} {result.best.passage.docTitle} {result.best.passage.section}
              </p>
            </>
          ) : (
            <>
              <p className={styles.verdict} data-tone="warn">
                <AlertIcon size={20} /> {result.status === "empty-query" ? "Nothing to search for" : "Not enough evidence"}
              </p>
              <p className={styles.refusal}>
                {result.status === "empty-query"
                  ? "Use at least one meaningful word."
                  : "No passage in this corpus supports an answer, so the question goes to a person instead of getting a guess."}
              </p>
              {result.best ? (
                <div className={styles.closest}>
                  <p className={styles.closestLabel}>
                    Closest passage, not enough to answer · {result.best.passage.docTitle} {result.best.passage.section}
                  </p>
                  <p className={styles.closestText}>
                    {highlightSegments(result.best.passage.text, result.terms).map((seg, i) =>
                      seg.hit ? <mark key={i}>{seg.text}</mark> : <span key={i}>{seg.text}</span>,
                    )}
                  </p>
                </div>
              ) : null}
            </>
          )}
          <p className={styles.why}>{result.explanation}</p>
        </div>
      </div>

      <details className={styles.inspect} data-part="inspect">
        <summary className="disclosure-summary">Inspect the ranking</summary>
        <div className={styles.inspectBody}>
          <p>
            Query terms after stemming: <code>{result.terms.join(", ") || "—"}</code>. The gate needs a best score of at
            least {EVIDENCE_THRESHOLDS.minScore.toFixed(1)} <em>and</em> {Math.round(EVIDENCE_THRESHOLDS.minCoverage * 100)}% of the
            terms in one passage.
          </p>
          <div {...ranking} className={styles.tableScroll} role="region" aria-labelledby={`${uid}-ranking`}>
            <table className={styles.table}>
              <caption id={`${uid}-ranking`} className="visually-hidden">
                Top candidate passages
              </caption>
              <thead>
                <tr>
                  <th scope="col">Passage</th>
                  <th scope="col">Score</th>
                  <th scope="col">Terms matched</th>
                </tr>
              </thead>
              <tbody>
                {result.candidates.length === 0 ? (
                  <tr>
                    <td colSpan={3}>No passage shares a term with the question.</td>
                  </tr>
                ) : (
                  result.candidates.map((c) => (
                    <tr key={c.passage.id}>
                      <td>
                        {c.passage.docTitle} {c.passage.section}
                      </td>
                      <td className="tnum">{c.score.toFixed(2)}</td>
                      <td className="tnum">
                        {c.matched.length}/{result.terms.length} ({Math.round(c.coverage * 100)}%)
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className={styles.small}>
            Corpus: {SAMPLE_CORPUS.length} passages across {new Set(SAMPLE_CORPUS.map((p) => p.docId)).size} fictional
            documents. Illustrative only — not the retrieval stack of any employer or client.
          </p>
        </div>
      </details>
    </section>
  );
}
