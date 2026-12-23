import Link from "next/link";
import { ArrowDown, ArrowRight } from "@/components/icons";
import { BookingLink } from "@/components/site/BookingLink";
import { person, PITCH } from "@/content/site";
import { proofLine } from "@/content/products/logic";
import type { Product } from "@/content/products/types";
import styles from "./IdentityHero.module.css";

/**
 * v2 opening (handoff/DESIGN.md, "Narrative and information architecture"):
 * name, exact role, the editorial pitch and supported proof. Counts appear
 * only from published records; nothing here waits for a video.
 */
export function IdentityHero({ products }: { products: readonly Product[] }) {
  const proof = proofLine(products);
  return (
    <section id="intro" className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.identity}>
          <p className="label">
            {person.location} · {person.timezone}
          </p>
          <h1 id="hero-title" className={styles.name}>
            <span>Albert</span> <span>Arguelles</span>
          </h1>
          <p className={styles.role}>{person.role}</p>
          <p className={styles.pitch}>{PITCH}</p>
          <p className={styles.proof}>
            10+ years building software
            {proof ? <span data-testid="proof-line"> · {proof}</span> : null}
          </p>
        </div>
        <div className={styles.side}>
          <p className="label">Selected work · a closer look</p>
          <p className={styles.bigline}>
            Different products. <br />
            One person who can connect the pieces.
          </p>
          <div className={styles.actions}>
            <a className="button button--primary" href="#work">
              Explore the work <ArrowDown size={15} />
            </a>
            {products.length ? (
              <Link className="button" href="/work">
                View rundown <ArrowRight size={15} />
              </Link>
            ) : null}
          </div>
          <p className={styles.reach}>
            <BookingLink variant="inline" className={styles.booking} />
            <Link href="/resume" className="text-link">
              Résumé
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
