import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import type { Project } from "@/content/projects";
import styles from "./ResumeWork.module.css";

const LAB_ANCHOR = { invoice: "/lab#demo", search: "/lab#search", inventory: "/lab#inventory" } as const;

/**
 * The five systems from Albert's résumé (owner's choice, 21 Dec 2026), shown
 * as labelled résumé-based work — never as monitors or live products
 * (handoff/DESIGN.md v2: "Existing independently supported work can remain as
 * labeled résumé-based experience").
 */
export function ResumeWork({ projects, level = 2, title = "Also from the résumé" }: { projects: readonly Project[]; level?: 2 | 3; title?: string }) {
  const H = level === 2 ? "h2" : "h3";
  const Item = level === 2 ? "h3" : "h4";
  return (
    <div className={styles.block} data-testid="resume-work">
      <div className={styles.head}>
        <p className="basis" data-basis="record">
          From the résumé
        </p>
        <H id="resume-work-title" className={styles.title}>
          {title}
        </H>
        <p className={styles.note}>
          Systems I built at Azumo and WEBDADDY, described from my résumé. They are not live product pages; three have interactive
          reconstructions with sample data in the <Link href="/lab">Lab</Link>.
        </p>
      </div>
      <ol className={styles.list} aria-labelledby="resume-work-title">
        {projects.map((p) => (
          <li key={p.slug} className={styles.item}>
            <span className={styles.index} aria-hidden="true">
              {p.index}
            </span>
            <div className={styles.body}>
              <Item className={styles.itemTitle}>
                <Link href={`/work/${p.slug}`}>{p.title}</Link>
              </Item>
              <p className="label">
                {p.employer.name} · {p.employer.period}
              </p>
              <p className={styles.result}>{p.result}</p>
              <p className={styles.links}>
                <Link href={`/work/${p.slug}`} className="text-link">
                  Read the case study <ArrowRight size={14} />
                  <span className="visually-hidden">: {p.title}</span>
                </Link>
                {p.demo ? (
                  <Link href={LAB_ANCHOR[p.demo.kind]} className="text-link">
                    Try it in the Lab <ArrowRight size={14} />
                    <span className="visually-hidden">: {p.demo.label}</span>
                  </Link>
                ) : null}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
