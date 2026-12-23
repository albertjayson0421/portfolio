import type { Project } from "@/content/projects";
import { ProjectIllustration } from "./ProjectArt";
import styles from "./Walkthrough.module.css";

/**
 * Illustrated walkthrough for projects without footage or an interactive
 * reconstruction. No play button: there is nothing to play.
 */
export function Walkthrough({ project, showFigure = true }: { project: Project; showFigure?: boolean }) {
  const w = project.walkthrough;
  if (!w) return null;
  return (
    <section
      id="walkthrough"
      className={styles.walk}
      aria-labelledby="walkthrough-title"
      data-figure={showFigure ? "true" : "false"}
    >
      <div className={styles.head}>
        <p className="basis" data-basis="reconstruction">
          Illustrated walkthrough
        </p>
        <h2 id="walkthrough-title" className={styles.title}>
          {w.title}
        </h2>
        <p className={styles.intro}>{w.intro}</p>
      </div>
      {showFigure ? (
        <div className={styles.figure}>
          <ProjectIllustration slug={project.slug} />
        </div>
      ) : null}
      <ol className={styles.steps}>
        {w.steps.map((s, i) => (
          <li key={s.title} className={styles.step} data-focal={s.focal ? "true" : undefined}>
            <span className={styles.n} aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className={styles.stepTitle}>{s.title}</h3>
            {s.focal ? <p className={styles.focalTag}>Where the run pauses</p> : null}
            <p>{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
