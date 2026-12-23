import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { InvoiceDemo } from "@/components/demo/InvoiceDemo";
import { InventoryDemo } from "@/components/demo/InventoryDemo";
import { SearchDemo } from "@/components/demo/SearchDemo";
import { InstrumentNotes } from "@/components/home/InstrumentNotes";
import { LabHero } from "@/components/lab/LabHero";
import { SceneController } from "@/components/scene/SceneController";
import { BookingLink } from "@/components/site/BookingLink";
import { ChapterRail } from "@/components/site/ChapterRail";
import { publishedProjects } from "@/content/projects";
import { LAB_CHAPTERS } from "@/content/site";
import { pageTitle, socialMetadata } from "@/content/social";
import styles from "./lab.module.css";

const description =
  "Interactive reconstructions with sample data: an invoice exception, evidence-gated search and a duplicate goods receipt — opened by a 3D instrument.";
export const metadata: Metadata = {
  title: "The Lab",
  description,
  alternates: { canonical: "/lab" },
  ...socialMetadata({ title: pageTitle("The Lab"), description, path: "/lab" }),
};

/**
 * The Lab (owner's choice, 21 Dec 2026): v1's instrument scene and the three
 * reconstructions, as a secondary destination. The scene runs here only
 * (boot script + SceneController); it lands its sheet on the invoice (#demo).
 */
export default function LabPage() {
  const cases = publishedProjects();
  return (
    <>
      <ChapterRail chapters={LAB_CHAPTERS} />
      <SceneController />
      <LabHero />
      <InstrumentNotes />
      <InvoiceDemo id="demo" sceneTarget />
      <div className="container section">
        <SearchDemo id="search" />
      </div>
      <div className="container section">
        <InventoryDemo id="inventory" />
      </div>
      <section className={`section rule-top ${styles.more}`} aria-labelledby="lab-more-title">
        <div className={`container ${styles.moreGrid}`}>
          <div>
            <p className="label">Case studies</p>
            <h2 id="lab-more-title" className={styles.moreTitle}>
              The systems behind the reconstructions
            </h2>
            <p className={styles.moreText}>
              Each case study has the record from my résumé, a labelled recording of the reconstruction and what is simulated.
            </p>
            <BookingLink variant="primary" />
          </div>
          <ul className={styles.cases}>
            {cases.map((p) => (
              <li key={p.slug}>
                <Link href={`/work/${p.slug}`} className={styles.case}>
                  <span className="label">
                    {p.employer.name} · {p.employer.period}
                  </span>
                  <span className={styles.caseTitle}>
                    {p.title} <ArrowRight size={15} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
