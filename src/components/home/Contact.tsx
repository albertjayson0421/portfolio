import Link from "next/link";
import { person } from "@/content/site";
import { BookingLink } from "@/components/site/BookingLink";
import styles from "./Contact.module.css";

export function Contact({ label = "Contact" }: { label?: string }) {
  return (
    <section id="contact" className={`section ${styles.contact}`} aria-labelledby="contact-title">
      <div className="container grid">
        <div className={styles.main}>
          <p className="label">{label}</p>
          <h2 id="contact-title" className={styles.question}>
            {person.closingQuestion}
          </h2>
          <p className={styles.lede}>
            Bring the product or the problem. We can look at where it stands today and what it would take to ship the
            next version.
          </p>
          <div className={styles.cta}>
            <BookingLink variant="primary" />
          </div>
        </div>
        <dl className={styles.details}>
          <div>
            <dt className="label">Email</dt>
            <dd>
              <a href={`mailto:${person.email}`}>{person.email}</a>
            </dd>
          </div>
          <div>
            <dt className="label">LinkedIn</dt>
            <dd>
              <a href={person.linkedin} target="_blank" rel="noopener noreferrer">
                {person.linkedinLabel}
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </dd>
          </div>
          <div>
            <dt className="label">Résumé</dt>
            <dd>
              <Link href="/resume">Read or print the résumé</Link>
            </dd>
          </div>
          <div>
            <dt className="label">Based in</dt>
            <dd>
              {person.location} ({person.timezone})
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
