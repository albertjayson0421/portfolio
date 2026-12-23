import styles from "./InstrumentNotes.module.css";

const PLATES = [
  {
    n: "Plate 1",
    title: "Read",
    body: "Pull the fields off the page: who sent it, what was bought, how many, how much.",
  },
  {
    n: "Plate 2",
    title: "Check",
    body: "Recompute what the page claims, and compare its ID with everything already processed.",
  },
  {
    n: "Plate 3",
    title: "Route",
    body: "Approve, hold, or ask a person — and point at the field that decided it.",
  },
];

/**
 * The interlude between the opening frame and the demo. On wide screens with
 * motion allowed it gives the pinned instrument room to move; elsewhere it is
 * a compact explainer of what the three plates stand for.
 */
export function InstrumentNotes() {
  return (
    <section className={styles.notes} aria-labelledby="instrument-title" data-scene-notes="">
      <div className={`container grid ${styles.grid}`}>
        <div className={styles.head}>
          <p className="label">How the instrument works</p>
          <h2 id="instrument-title" className={styles.title}>
            Three plates, one sheet of paper.
          </h2>
        </div>
        <ol className={styles.plates}>
          {PLATES.map((p) => (
            <li key={p.title} className={styles.plate}>
              <span className="label">{p.n}</span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
