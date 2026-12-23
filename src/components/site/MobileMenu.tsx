"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { MENU_LINKS, person } from "@/content/site";
import { CloseIcon, MenuIcon } from "@/components/icons";
import { BookingLink } from "./BookingLink";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./MobileMenu.module.css";

/**
 * Small-screen menu built on <details>, so it opens without JavaScript.
 * With JavaScript it also closes on Escape and after choosing a link.
 */
export function MobileMenu() {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const close = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("a") && ref.current) ref.current.open = false;
  };

  return (
    <details className={styles.menu} ref={ref}>
      <summary className={styles.summary}>
        <span className={styles.closed}>
          <MenuIcon size={18} />
        </span>
        <span className={styles.opened}>
          <CloseIcon size={18} />
        </span>
        <span className={styles.summaryText}>Menu</span>
      </summary>
      <div className={styles.panel} onClick={close}>
        <nav aria-label="Menu">
          <ol className={styles.list}>
            {MENU_LINKS.map((l, i) => (
              <li key={l.href}>
                <Link href={l.href}>
                  <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
                  {l.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <BookingLink variant="menu" />
        {/* Shown only below 360px, where the header has no room for the switch. */}
        <p className={styles.theme}>
          <span aria-hidden="true">Dark theme</span>
          <ThemeToggle />
        </p>
        <div className={styles.contact}>
          <a href={`mailto:${person.email}`}>{person.email}</a>
          <a href={person.linkedin} rel="noopener noreferrer" target="_blank">
            LinkedIn<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </details>
  );
}
