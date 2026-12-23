import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { ResumeWork } from "@/components/v2/ResumeWork";
import { Rundown } from "@/components/v2/Rundown";
import { getProducts } from "@/content/products";
import { proofLine } from "@/content/products/logic";
import { publishedProjects } from "@/content/projects";
import { pageTitle, socialMetadata } from "@/content/social";
import styles from "./work.module.css";

const description = "Every product, with category, my role, stack and years — plus the systems from my résumé and the Lab.";
export const metadata: Metadata = {
  title: "Work",
  description,
  alternates: { canonical: "/work" },
  ...socialMetadata({ title: pageTitle("Work"), description, path: "/work" }),
};

/** /work = the rundown (handoff/DESIGN.md v2). Zero products: the editorial state. */
export default function WorkPage() {
  const products = getProducts();
  const resume = publishedProjects();
  const proof = proofLine(products);
  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.head}>
        <p className="label">{products.length ? "Work · the rundown" : "Work"}</p>
        <h1 className={styles.title}>{products.length ? "Everything, at a glance." : "Selected work"}</h1>
        <p className="lede" data-testid={products.length ? undefined : "work-empty"}>
          {products.length ? `${proof}. Product, category, my role, stack and years.` : "Detailed product stories are being prepared."}
        </p>
      </header>

      {products.length ? (
        <section aria-label="Rundown" className={styles.rundown}>
          <Rundown products={products} />
        </section>
      ) : null}

      <section className={styles.resume} aria-labelledby="resume-work-title">
        <ResumeWork projects={resume} level={2} title={products.length ? "Also from the résumé" : "Systems from my résumé"} />
      </section>

      <p className={`${styles.lab} no-print`}>
        <Link href="/lab" className="text-link">
          Explore the Lab: interactive reconstructions <ArrowRight size={14} />
        </Link>
      </p>
    </div>
  );
}
