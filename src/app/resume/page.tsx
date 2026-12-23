import type { Metadata } from "next";
import { BOOKING_URL, SITE_URL, person } from "@/content/site";
import { education, resumeSummary, roles, skills } from "@/content/experience";
import { pageTitle, socialMetadata } from "@/content/social";
import { BookingLink } from "@/components/site/BookingLink";
import { PrintButton } from "./PrintButton";
import styles from "./resume.module.css";

const description = `Résumé of ${person.fullName}, ${person.role}.`;
export const metadata: Metadata = {
  title: "Résumé",
  description,
  alternates: { canonical: "/resume" },
  ...socialMetadata({ title: pageTitle("Résumé"), description, path: "/resume" }),
};

/**
 * Public, print-friendly résumé. Deliberately omits the phone number and any
 * street-level address that appear on the private original.
 */
export default function ResumePage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={`${styles.toolbar} no-print`}>
        <PrintButton />
        <BookingLink variant="inline" />
      </div>

      <div className={styles.layout}>
      <nav aria-label="Résumé contents" className={`${styles.index} no-print`}>
        <p className="label">On this page</p>
        <ol>
          <li>
            <a href="#r-summary">Summary</a>
          </li>
          <li>
            <a href="#r-experience">Experience</a>
            <ol>
              {roles.map((r) => (
                <li key={r.company}>
                  <a href={`#r-${r.company.toLowerCase()}`}>
                    {r.company} <span className={styles.indexDates}>{r.start.slice(-4)}–{r.end.slice(-4)}</span>
                  </a>
                </li>
              ))}
            </ol>
          </li>
          <li>
            <a href="#r-education">Education</a>
          </li>
          <li>
            <a href="#r-skills">Skills</a>
          </li>
        </ol>
      </nav>

      <article className={styles.resume} aria-labelledby="resume-name">
        <header className={styles.head}>
          <h1 id="resume-name" className={styles.name}>
            {person.fullName}
          </h1>
          <p className={styles.role}>{person.role}</p>
          <ul className={styles.contact}>
            <li>{person.location}</li>
            <li>
              <a href={`mailto:${person.email}`}>{person.email}</a>
            </li>
            <li>
              <a href={person.linkedin}>{person.linkedinLabel}</a>
            </li>
            <li className={styles.printOnly}>Portfolio: {SITE_URL}</li>
            <li className={styles.printOnly}>Book a meeting: {BOOKING_URL}</li>
          </ul>
        </header>

        <section aria-labelledby="r-summary" className={styles.block}>
          <h2 id="r-summary" className={styles.h2}>
            Summary
          </h2>
          <p>{resumeSummary}</p>
        </section>

        <section aria-labelledby="r-experience" className={styles.block}>
          <h2 id="r-experience" className={styles.h2}>
            Professional experience
          </h2>
          {roles.map((r) => (
            <div key={r.company} className={styles.role2}>
              <div className={styles.roleHead}>
                <h3 className={styles.h3} id={`r-${r.company.toLowerCase()}`}>
                  {r.title}, {r.company}
                </h3>
                <p className={`${styles.dates} tnum`}>
                  {r.start} – {r.end} · {r.location}
                </p>
              </div>
              <ul className={styles.bullets}>
                {r.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section aria-labelledby="r-education" className={styles.block}>
          <h2 id="r-education" className={styles.h2}>
            Education
          </h2>
          <div className={styles.roleHead}>
            <h3 className={styles.h3}>
              {education.degree}, {education.school}
            </h3>
            <p className={`${styles.dates} tnum`}>
              {education.period} · {education.location}
            </p>
          </div>
        </section>

        <section aria-labelledby="r-skills" className={styles.block}>
          <h2 id="r-skills" className={styles.h2}>
            Skills
          </h2>
          <dl className={styles.skills}>
            {skills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items}</dd>
              </div>
            ))}
          </dl>
        </section>
      </article>
      </div>
    </div>
  );
}
