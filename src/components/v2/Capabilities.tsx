import Link from "next/link";
import { channelsOf, countLabel, technologiesOf, toId } from "@/content/products/logic";
import type { Product } from "@/content/products/types";
import styles from "./Capabilities.module.css";

/**
 * "What I build": one short entry per category that actually has published
 * products, built only from their records (names, purposes, listed stacks).
 */
export function Capabilities({ products, label }: { products: readonly Product[]; label: string }) {
  const channels = channelsOf(products);
  if (!channels.length) return null;
  return (
    <section id="categories" className={`section rule-top ${styles.section}`} aria-labelledby="categories-title">
      <div className="container">
        <p className="label">{label}</p>
        <h2 id="categories-title" className={styles.title}>
          What I build
        </h2>
        <ul className={styles.grid}>
          {channels.map((c) => {
            const items = products.filter((p) => p.category && toId(p.category) === c.id);
            const techs = technologiesOf(items).slice(0, 6);
            return (
              <li key={c.id} className={styles.card}>
                <h3 className={styles.cardTitle}>{c.label}</h3>
                <p className="label">{countLabel(c.count)}</p>
                <ul className={styles.products}>
                  {items.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/work/${p.slug}`}>{p.name}</Link>
                      {p.purpose ? <span className={styles.purpose}>{p.purpose}</span> : null}
                    </li>
                  ))}
                </ul>
                {techs.length ? (
                  <p className={styles.techs}>
                    <span className={styles.techsLabel}>Built with</span> {techs.map((t) => t.label).join(", ")}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
