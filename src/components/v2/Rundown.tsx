import Link from "next/link";
import { printableUrl } from "@/content/products/logic";
import type { Product } from "@/content/products/types";
import styles from "./Rundown.module.css";

/**
 * The rundown (handoff/DESIGN.md v2, "Rundown and print"): Product / Category
 * / My role / Stack / Years / Visit or details. A column exists only when
 * some product supplied it; gaps show an em dash, never a guess. Phones get a
 * labelled stacked list with the same fields.
 */
export function Rundown({ products }: { products: readonly Product[] }) {
  const cols = {
    category: products.some((p) => p.category),
    stack: products.some((p) => p.technologies.length),
    years: products.some((p) => p.years),
  };
  const dash = <span aria-label="not supplied">—</span>;
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table} data-testid="rundown-table">
          <caption className="visually-hidden">Every product: category, my role, stack, years and links</caption>
          <thead>
            <tr>
              <th scope="col">Product</th>
              {cols.category ? <th scope="col">Category</th> : null}
              <th scope="col">My role</th>
              {cols.stack ? <th scope="col">Stack</th> : null}
              {cols.years ? <th scope="col">Years</th> : null}
              <th scope="col" className={styles.linkCol}>
                Visit or details
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.slug}>
                <th scope="row">
                  <Link href={`/work/${p.slug}`} className={styles.name}>
                    {p.name}
                  </Link>
                  {p.purpose ? <span className={styles.purpose}>{p.purpose}</span> : null}
                  {/* On paper the link column gives way to the address itself, on its own line. */}
                  {p.liveUrl ? (
                    <span className={styles.printUrl} data-print-url="">
                      Live site: {printableUrl(p.liveUrl)}
                    </span>
                  ) : null}
                </th>
                {cols.category ? <td>{p.category ?? dash}</td> : null}
                <td>{p.role}</td>
                {cols.stack ? <td>{p.technologies.length ? p.technologies.join(", ") : dash}</td> : null}
                {cols.years ? <td className="tnum">{p.years ?? dash}</td> : null}
                <td className={`${styles.links} ${styles.linkCol}`}>
                  <Link href={`/work/${p.slug}`}>
                    Details<span className="visually-hidden">: {p.name}</span>
                  </Link>
                  {p.liveUrl ? (
                    <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" data-visit="">
                      Visit ↗<span className="visually-hidden"> {p.name} (opens in a new tab)</span>
                    </a>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ol className={styles.cards} aria-label="Every product" data-testid="rundown-list">
        {products.map((p) => (
          <li key={p.slug} className={styles.card}>
            <h2 className={styles.cardName}>
              <Link href={`/work/${p.slug}`}>{p.name}</Link>
            </h2>
            {p.purpose ? <p className={styles.purpose}>{p.purpose}</p> : null}
            <dl className={styles.fields}>
              {cols.category ? (
                <div>
                  <dt>Category</dt>
                  <dd>{p.category ?? dash}</dd>
                </div>
              ) : null}
              <div>
                <dt>My role</dt>
                <dd>{p.role}</dd>
              </div>
              {cols.stack ? (
                <div>
                  <dt>Stack</dt>
                  <dd>{p.technologies.length ? p.technologies.join(", ") : dash}</dd>
                </div>
              ) : null}
              {cols.years ? (
                <div>
                  <dt>Years</dt>
                  <dd>{p.years ?? dash}</dd>
                </div>
              ) : null}
            </dl>
            <p className={styles.links}>
              <Link href={`/work/${p.slug}`}>
                Details<span className="visually-hidden">: {p.name}</span>
              </Link>
              {p.liveUrl ? (
                <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">
                  Visit ↗<span className="visually-hidden"> {p.name} (opens in a new tab)</span>
                </a>
              ) : null}
            </p>
          </li>
        ))}
      </ol>
    </>
  );
}
