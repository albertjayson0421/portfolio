import Link from "next/link";
import { education, roles } from "@/content/experience";
import { ArrowRight } from "@/components/icons";
import styles from "./Experience.module.css";

export function Experience({ label = "Experience" }: { label?: string }) {
  return (
    <section id="experience" className={`section ${styles.experience}`} aria-labelledby="experience-title">
      <div className="container grid">
        <div className={styles.head}>
          <p className="label">{label}</p>
          <h2 id="experience-title" className="h2">
            Ten years, from features to architecture.
          </h2>
          <p className={styles.lede}>
            Product engineering in Singapore, then platforms and integrations, then architecture, AI automation and
            mentoring.
          </p>
          <Link href="/resume" className="text-link">
            Full résumé <ArrowRight size={14} />
          </Link>
        </div>
        <ol className={styles.roles}>
          {roles.map((r) => (
            <li key={r.company} className={styles.role}>
              <div className={styles.when}>
                <p className={`${styles.dates} tnum`}>
                  {r.start} – {r.end}
                </p>
                <p className={styles.scope}>{r.scope}</p>
              </div>
              <div className={styles.what}>
                <h3 className={styles.company}>{r.company}</h3>
                <p className={styles.title}>
                  {r.title} · {r.location}
                </p>
                <ul className={styles.highlights}>
                  {r.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
          <li className={styles.role}>
            <div className={styles.when}>
              <p className={`${styles.dates} tnum`}>{education.period}</p>
              <p className={styles.scope}>Education</p>
            </div>
            <div className={styles.what}>
              <h3 className={styles.company}>{education.school}</h3>
              <p className={styles.title}>
                {education.degree} · {education.location}
              </p>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
