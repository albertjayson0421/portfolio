import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@/components/icons";
import { BookingLink } from "@/components/site/BookingLink";
import type { Product } from "@/content/products/types";
import { Facts } from "./Facts";
import { ProductPlayer } from "./ProductPlayer";
import styles from "./ProductPage.module.css";

const STORY = [
  { key: "problem", heading: "The problem" },
  { key: "contribution", heading: "What I built" },
  { key: "technology", heading: "How it is built" },
  { key: "outcome", heading: "What changed" },
] as const;

/** /work/[slug] for an approved product (handoff/DESIGN.md v2). */
export function ProductPage({ product, prev, next }: { product: Product; prev?: Product; next?: Product }) {
  const story = STORY.filter((s) => product.story[s.key]);
  return (
    <article className={styles.page} aria-labelledby="product-title" data-testid="product-page">
      <div className="container">
        <nav aria-label="Breadcrumb" className={styles.crumbs}>
          <ol>
            <li>
              <Link href="/#work">
                <ArrowLeft size={14} /> Work
              </Link>
            </li>
            <li>
              <Link href="/work">Rundown</Link>
            </li>
            <li aria-current="page">{product.name}</li>
          </ol>
        </nav>

        <header className={styles.head}>
          <p className="label">
            Channel {String(product.channel).padStart(2, "0")}
            {product.category ? ` · ${product.category}` : ""}
          </p>
          <h1 id="product-title" className={styles.title}>
            {product.name}
          </h1>
          {product.purpose ? <p className={styles.purpose}>{product.purpose}</p> : null}
          {product.domain ? <p className={styles.domain}>{product.domain}</p> : null}
        </header>

        <div className={styles.body}>
          <div className={styles.media}>
            <ProductPlayer product={product} />
          </div>
          <aside className={styles.facts} aria-label="Facts">
            <Facts product={product} />
            {product.liveUrl ? (
              <a className="button" href={product.liveUrl} target="_blank" rel="noopener noreferrer" data-action="visit">
                Visit live site <ArrowUpRight size={15} />
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ) : null}
          </aside>
        </div>

        {story.length ? (
          <div className={styles.story}>
            {story.map((s) => (
              <section key={s.key} className={styles.storyPart} aria-labelledby={`story-${s.key}`}>
                <h2 id={`story-${s.key}`} className={styles.storyHeading}>
                  {s.heading}
                </h2>
                <p>{product.story[s.key]}</p>
              </section>
            ))}
          </div>
        ) : null}

        <footer className={styles.foot}>
          {prev && next ? (
            <nav aria-label="More products" className={styles.neighbours}>
              <Link href={`/work/${prev.slug}`} className={styles.neighbour}>
                <span className="label">Previous</span>
                <span className={styles.neighbourName}>
                  <ArrowLeft size={15} /> {prev.name}
                </span>
              </Link>
              <Link href={`/work/${next.slug}`} className={styles.neighbour} data-align="end">
                <span className="label">Next</span>
                <span className={styles.neighbourName}>
                  {next.name} <ArrowRight size={15} />
                </span>
              </Link>
            </nav>
          ) : null}
          <div className={styles.book}>
            <p className={styles.bookLine}>Want to talk through a product like this?</p>
            <BookingLink variant="primary" />
          </div>
        </footer>
      </div>
    </article>
  );
}
