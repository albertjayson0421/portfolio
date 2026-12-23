import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import styles from "./LabTeaser.module.css";

const ITEMS = [
  { href: "/lab#demo", title: "Invoice exception", body: "Break a sample invoice and watch validation catch the wrong total or a reused ID." },
  { href: "/lab#search", title: "Evidence-gated search", body: "Ask a sample handbook. It quotes its source, and refuses when the evidence is thin." },
  { href: "/lab#inventory", title: "Duplicate receipt", body: "Deliver the same goods receipt twice. Stock rises once." },
];

/** The Lab (owner's choice, 21 Dec 2026): a secondary destination for the v1 reconstructions. */
export function LabTeaser({ label }: { label: string }) {
  return (
    <section id="lab" className={`section rule-top ${styles.section}`} aria-labelledby="lab-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.head}>
          <p className="label">{label}</p>
          <h2 id="lab-title" className={styles.title}>
            The Lab
          </h2>
          <p className={styles.lede}>
            Three systems from my résumé, rebuilt with sample data so you can break them and watch them recover — opened by the 3D
            instrument from this site’s first edition. Everything runs in your browser.
          </p>
          <Link href="/lab" className="button button--primary">
            Open the Lab <ArrowRight size={15} />
          </Link>
        </div>
        <ul className={styles.items}>
          {ITEMS.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className={styles.item}>
                <span className={styles.itemTitle}>
                  {i.title} <ArrowRight size={15} />
                </span>
                <span className={styles.itemBody}>{i.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
