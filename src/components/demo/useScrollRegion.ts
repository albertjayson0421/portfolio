"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A data table that scrolls sideways inside its own box on very narrow
 * screens (a phone at 200% zoom is 180-195 CSS px), so the page itself never
 * does; WCAG's reflow rule allows this for data tables. While the table is
 * wider than the box, the box joins the tab order so the keyboard can scroll
 * it; on wider screens nothing scrolls and no tab stop is added.
 */
export function useScrollRegion<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const check = () => setScrolls(box.scrollWidth > box.clientWidth + 1);
    check();
    // The box resizes with the window; the table, with its results.
    const observer = new ResizeObserver(check);
    observer.observe(box);
    for (const child of Array.from(box.children)) observer.observe(child);
    return () => observer.disconnect();
  }, []);

  return { ref, tabIndex: scrolls ? 0 : undefined, "data-scrolls": scrolls ? "true" : undefined };
}
