import Link from "next/link";
import { BookingLink } from "./BookingLink";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./Header.module.css";

export function Header() {
  return (
    <>
      <header className={`${styles.header} no-print`}>
        <div className={`container ${styles.bar}`}>
          <Link href="/" className={styles.wordmark} aria-label="Albert Arguelles, home">
            <span className={styles.mark} aria-hidden="true" />
            <span className={styles.wordmarkText}>Albert Arguelles</span>
          </Link>
          <nav aria-label="Primary" className={styles.nav}>
            <ul>
              <li>
                <Link href="/#work">Work</Link>
              </li>
              <li>
                <Link href="/lab">Lab</Link>
              </li>
              <li>
                <Link href="/#experience">Experience</Link>
              </li>
              <li>
                <Link href="/resume">Résumé</Link>
              </li>
            </ul>
          </nav>
          <div className={styles.tools}>
            <ThemeToggle className={styles.theme} />
            <BookingLink variant="header" className={styles.booking} />
            <MobileMenu />
          </div>
        </div>
      </header>
      <div className={`${styles.mobileBooking} no-print`}>
        <BookingLink variant="bar" />
      </div>
    </>
  );
}
