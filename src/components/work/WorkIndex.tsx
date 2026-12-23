"use client";

import Link from "next/link";
import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { ArrowDown, ArrowRight } from "@/components/icons";
import { PreviewVideo } from "@/components/media/PreviewVideo";
import { useMediaQuery } from "@/lib/preferences";
import type { WorkItem } from "./types";
import { MediaActions } from "./MediaActions";
import { ProjectArt } from "./ProjectArt";
import styles from "./WorkIndex.module.css";

interface Props {
  featured: WorkItem[];
  all: WorkItem[];
}

/**
 * Selected work as a numbered editorial index with one changing preview.
 * Hover or keyboard focus updates the preview; on touch at desktop widths the
 * first tap selects and the explicit link (or a second tap) opens.
 */
export function WorkIndex({ featured, all }: Props) {
  const [active, setActive] = useState(featured[0]?.project.slug ?? "");
  const [intent, setIntent] = useState(false);
  const pointer = useRef<string>("mouse");
  const wide = useMediaQuery("(min-width: 1024px)", true);
  const activeItem = featured.find((f) => f.project.slug === active) ?? featured[0];

  const onTitleClick = (slug: string) => (e: MouseEvent) => {
    if (pointer.current === "touch" && wide && active !== slug) {
      e.preventDefault();
      setActive(slug);
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    pointer.current = e.pointerType;
  };

  return (
    <section id="work" className={`section ${styles.work}`} aria-labelledby="work-title">
      <div className="container">
        <div className={styles.head}>
          <p className="label">03 / Selected work</p>
          <h2 id="work-title" className="h2">
            Selected work
          </h2>
          <p className="lede">
            Three systems I built, each with a reconstruction you can operate. Results come from my résumé and are
            scoped to my role; demos run on fictional data.
          </p>
          <a href="#all-work" className="text-link">
            Jump to the complete list ({all.length} projects) <ArrowDown size={14} />
          </a>
        </div>

        <div className={styles.featured}>
          <ol className={styles.list}>
            {featured.map((item) => {
              const p = item.project;
              const isActive = p.slug === active;
              return (
                <li
                  key={p.slug}
                  className={styles.row}
                  data-active={isActive ? "true" : "false"}
                  onMouseEnter={() => {
                    if (pointer.current !== "touch") {
                      setActive(p.slug);
                      setIntent(true);
                    }
                  }}
                  onMouseLeave={() => setIntent(false)}
                  onFocus={() => {
                    setActive(p.slug);
                    setIntent(true);
                  }}
                  onBlur={() => setIntent(false)}
                  onPointerDown={onPointerDown}
                >
                  <span className={styles.num} aria-hidden="true">
                    {p.index}
                  </span>
                  <div className={styles.rowBody}>
                    <h3 className={styles.rowTitle}>
                      <Link href={`/work/${p.slug}`} onClick={onTitleClick(p.slug)} data-work-link={p.slug}>
                        <span className="visually-hidden">{p.index}. </span>
                        {p.shortTitle}
                      </Link>
                    </h3>
                    <p className={styles.rowMeta}>
                      {p.employer.name} · {p.employer.period}
                    </p>
                    <p className={styles.rowResult}>{p.result}</p>
                    {/* Phones/tablets: a thumbnail; the whole row opens the case study. */}
                    <div className={styles.inline}>
                      <ProjectArt project={p} sizes="(max-width: 767px) 40vw, 30vw" decorative />
                    </div>
                  </div>
                  <ArrowRight size={18} className={styles.rowArrow} />
                </li>
              );
            })}
          </ol>

          {activeItem ? (
            <div className={styles.preview} data-testid="work-preview" data-active-slug={activeItem.project.slug}>
              <div className={styles.previewMedia}>
                <ProjectArt project={activeItem.project} sizes="(min-width: 1440px) 680px, 46vw" />
                {activeItem.video ? <PreviewVideo video={activeItem.video} active={intent} /> : null}
              </div>
              <p className={styles.previewLabel}>
                <span className="label">
                  {activeItem.project.index} · {activeItem.project.shortTitle}
                </span>
              </p>
              <p className={styles.problem}>{activeItem.project.problem}</p>
              <MediaActions item={activeItem} />
            </div>
          ) : null}
        </div>

        <div id="all-work" className={styles.all}>
          <h3 className={styles.allTitle}>Complete list</h3>
          <ol className={styles.allList}>
            {all.map((item) => {
              const p = item.project;
              return (
                <li key={p.slug} className={styles.allRow}>
                  <span className={styles.num}>{p.index}</span>
                  <Link href={`/work/${p.slug}`} className={styles.allLink}>
                    {p.title}
                  </Link>
                  <span className={styles.allMeta}>
                    {p.employer.name} · {p.employer.period}
                  </span>
                  <span className={styles.allMedia}>{item.mediaSummary}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
