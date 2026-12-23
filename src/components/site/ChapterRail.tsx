"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import styles from "./ChapterRail.module.css";

export interface RailChapter {
  id: string;
  number: string;
  label: string;
}

function subscribe(cb: () => void) {
  let frame = 0;
  const onScroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      cb();
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    if (frame) cancelAnimationFrame(frame);
  };
}

/** The chapter whose top has passed 40% of the viewport, last one wins. */
function activeChapter(IDS: readonly string[]): string {
  const line = window.innerHeight * 0.4;
  let current = IDS[0];
  for (const id of IDS) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= line) current = id;
  }
  // At the very bottom, the last chapter is active even if short.
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
    current = IDS[IDS.length - 1];
  }
  return current;
}

/**
 * Thin chapter index for wide screens: descriptive anchor links plus a 2px
 * progress line. Hidden below 1280px, where the header menu lists chapters.
 */
export function ChapterRail({ chapters }: { chapters: readonly RailChapter[] }) {
  const ids = chapters.map((c) => c.id).join(",");
  const first = chapters[0]?.id ?? "";
  const getActive = useCallback(() => activeChapter(ids.split(",")), [ids]);
  const active = useSyncExternalStore(subscribe, getActive, () => first);
  // A chapter under the pointer or keyboard focus is named in the same
  // vertical slot as the current one, so nothing pops out over the copy.
  const [peek, setPeek] = useState<string | null>(null);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Progress is written straight to the DOM: no React render per frame.
    return subscribe(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      fill.current?.style.setProperty("transform", `scaleY(${p})`);
    });
  }, []);

  return (
    <nav aria-label="Chapters" className={`${styles.rail} no-print`}>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.fill} ref={fill} />
      </span>
      <div className={styles.column}>
        <ol className={styles.list}>
          {chapters.map((c) => (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                className={styles.link}
                aria-current={active === c.id ? "location" : undefined}
                onFocus={() => setPeek(c.id)}
                onBlur={() => setPeek(null)}
                onMouseEnter={() => setPeek(c.id)}
                onMouseLeave={() => setPeek(null)}
              >
                <span className={styles.num}>{c.number}</span>
                <span className={styles.lbl}>{c.label}</span>
              </a>
            </li>
          ))}
        </ol>
        {/* Below 1840px the names are set vertically beside the numbers: the
            current chapter, or the one being pointed at or focused. */}
        <span className={styles.current} aria-hidden="true" data-testid="rail-current" data-peek={peek ? "true" : undefined}>
          {chapters.find((c) => c.id === (peek ?? active))?.label}
        </span>
      </div>
    </nav>
  );
}
