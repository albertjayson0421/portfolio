import { BOOKING_URL } from "@/content/site";
import { Calendar, ArrowUpRight } from "@/components/icons";
import styles from "./BookingLink.module.css";

type Variant = "header" | "bar" | "primary" | "inline" | "menu";

/**
 * The one "Book a meeting" link. A plain anchor to Google Calendar: works
 * without JavaScript and always points at BOOKING_URL.
 */
export function BookingLink({ variant = "primary", className }: { variant?: Variant; className?: string }) {
  return (
    <a
      href={BOOKING_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={[styles.link, styles[variant], className].filter(Boolean).join(" ")}
      data-booking-link=""
    >
      <Calendar size={16} className={styles.icon} />
      <span className={styles.text}>Book a meeting</span>
      <span className={styles.via} aria-hidden="true">
        Google Calendar
      </span>
      <ArrowUpRight size={14} className={styles.ext} />
      <span className="visually-hidden">(Google Calendar, opens in a new tab)</span>
    </a>
  );
}
