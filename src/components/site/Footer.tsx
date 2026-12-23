import Link from "next/link";
import { person } from "@/content/site";
import { BookingLink } from "./BookingLink";
import { PreferenceControls } from "./PreferenceControls";
import styles from "./Footer.module.css";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={`${styles.footer} no-print`}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.about}>
          <p className={styles.name}>{person.fullName}</p>
          <p className="muted">
            {person.role} · {person.location}
          </p>
          <p className={`${styles.note} muted`}>
            Lab demos run on fictional sample data in your browser. Concept art shows fictional objects, not product
            screenshots. Videos marked “reconstruction” were recorded from those demos; product recordings carry their
            capture date.
          </p>
          <p className={`${styles.note} muted`}>© {year} {person.fullName}</p>
        </div>
        <nav aria-label="Footer" className={styles.links}>
          <BookingLink variant="inline" />
          <a href={`mailto:${person.email}`}>Email</a>
          <a href={person.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <Link href="/resume">Résumé</Link>
          <Link href="/work">All work</Link>
          <Link href="/lab">Lab</Link>
        </nav>
        <PreferenceControls />
      </div>
    </footer>
  );
}
