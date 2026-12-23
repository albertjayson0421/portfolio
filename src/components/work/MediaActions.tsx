import Link from "next/link";
import { ArrowRight, ArrowUpRight, PlayIcon } from "@/components/icons";
import { formatDuration } from "@/content/projects";
import type { WorkItem } from "./types";
import styles from "./WorkIndex.module.css";

/**
 * The four kinds of path, named distinctly: "Watch recording", "Watch
 * reconstruction", "Try demo", "Open live product". Each appears only when
 * backed by a real asset or interaction.
 *
 * Spaces separate icon, label and duration: flex layout ignores them, and
 * under 360px, where a link flows as wrapping text, they are the line breaks.
 */
export function MediaActions({ item, showCaseStudy = true }: { item: WorkItem; showCaseStudy?: boolean }) {
  const p = item.project;
  return (
    <div className={styles.actions}>
      {item.video ? (
        <Link href={`/work/${p.slug}#media`} className={styles.action} data-media-action="watch">
          <PlayIcon size={12} />{" "}
          {item.video.kind === "recording" ? "Watch recording" : "Watch reconstruction"}{" "}
          <span className={styles.dur}>{formatDuration(item.video.durationSec)}</span>
        </Link>
      ) : null}
      {item.demoHref ? (
        <Link href={item.demoHref} className={styles.action} data-media-action="demo">
          Try demo
        </Link>
      ) : null}
      {p.walkthrough ? (
        <Link href={`/work/${p.slug}#walkthrough`} className={styles.action} data-media-action="walkthrough">
          See walkthrough
        </Link>
      ) : null}
      {p.liveProductUrl ? (
        <a href={p.liveProductUrl} className={styles.action} target="_blank" rel="noopener noreferrer" data-media-action="live">
          Open live product <ArrowUpRight size={12} />
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      ) : null}
      {showCaseStudy ? (
        <Link href={`/work/${p.slug}`} className={`${styles.action} ${styles.primaryAction}`}>
          Case study <ArrowRight size={14} />
          <span className="visually-hidden">: {p.title}</span>
        </Link>
      ) : null}
    </div>
  );
}
