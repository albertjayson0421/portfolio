import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import type { Project } from "@/content/projects";
import type { Product } from "@/content/products/types";
import { ControlRoom } from "./ControlRoom";
import { ResumeWork } from "./ResumeWork";
import styles from "./WorkSection.module.css";

/**
 * Selected work. With no approved products this is the deliberate editorial
 * section from handoff/DESIGN.md v2 ("Zero-product production state") — no
 * empty screens, counts or spinners — followed by the labelled résumé-based
 * systems. With products it is the Control Room wall.
 */
export function WorkSection({ products, resume }: { products: Product[]; resume: readonly Project[] }) {
  if (!products.length) {
    return (
      <section id="work" className={styles.section} aria-labelledby="work-title" data-state="empty">
        <div className="container">
          <header className={styles.bar}>
            <p className="label">01 / Work</p>
            <h2 id="work-title" className={styles.title}>
              Selected work
            </h2>
          </header>
          <div className={styles.empty}>
            <p className={styles.emptyLine} data-testid="work-empty">
              Detailed product stories are being prepared.
            </p>
            <p className={styles.links}>
              <Link href="/resume" className="text-link">
                Read the résumé <ArrowRight size={14} />
              </Link>
              <Link href="/lab" className="text-link">
                Explore the Lab <ArrowRight size={14} />
              </Link>
            </p>
          </div>
          <ResumeWork projects={resume} level={3} title="Systems from my résumé" />
        </div>
      </section>
    );
  }
  return (
    <section id="work" className={styles.section} aria-labelledby="work-title" data-state="wall">
      <div className="container">
        <header className={`${styles.bar} ${styles.barRow}`}>
          <div>
            <p className="label">01 / Work in view</p>
            <h2 id="work-title" className={styles.title}>
              {products.length === 1 ? "Selected work" : "Choose a product to explore."}
            </h2>
          </div>
          <Link href="/work" className="text-link">
            View rundown <ArrowRight size={14} />
          </Link>
        </header>
        <ControlRoom products={products} />
      </div>
    </section>
  );
}
