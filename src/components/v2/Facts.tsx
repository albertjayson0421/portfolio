import { STACK_GROUPS, type Product } from "@/content/products/types";
import styles from "./Facts.module.css";

/**
 * A product's confirmed facts. Shared by the program (client) and product
 * pages (server); anything not supplied is omitted, never guessed.
 */
export function Facts({ product }: { product: Product }) {
  const groups = STACK_GROUPS.filter((g) => product.stack[g.key]?.length);
  const when = [product.years, product.team].filter(Boolean).join(" · ");
  return (
    <>
      <dl className={styles.list}>
        {product.audience ? (
          <div>
            <dt>Who it’s for</dt>
            <dd>{product.audience}</dd>
          </div>
        ) : null}
        <div>
          <dt>What I did</dt>
          <dd>{product.role}</dd>
        </div>
        {product.context || when ? (
          <div>
            <dt>Where and when</dt>
            <dd>{[product.context, when].filter(Boolean).join(" · ")}</dd>
          </div>
        ) : null}
        {groups.length ? (
          <div>
            <dt>Built with</dt>
            <dd>
              <ul className={styles.stack}>
                {groups.map((g) => (
                  <li key={g.key}>
                    <span className={styles.group}>{g.label}</span> {product.stack[g.key]!.join(", ")}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ) : null}
        {product.outcome ? (
          <div>
            <dt>Outcome</dt>
            <dd>{product.outcome}</dd>
          </div>
        ) : null}
      </dl>
      {product.clientPermission || product.anonymous ? (
        <p className={styles.provenance}>
          {product.clientPermission ? <span className="basis">Client work, shown with permission</span> : null}
          {product.anonymous ? <span className="basis">Client not named · text only</span> : null}
        </p>
      ) : null}
    </>
  );
}
