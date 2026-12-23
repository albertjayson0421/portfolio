import { SITE_URL, person } from "./site";
import { education } from "./experience";

/** Person structured data. Only facts stated on the résumé. */
export function personJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.fullName,
    alternateName: person.displayName,
    givenName: person.givenName,
    familyName: person.familyName,
    jobTitle: person.role,
    description: person.description,
    url: SITE_URL,
    email: `mailto:${person.email}`,
    address: {
      "@type": "PostalAddress",
      addressRegion: person.region,
      addressCountry: person.countryCode,
    },
    sameAs: [person.linkedin],
    alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
    knowsAbout: [
      "Document processing",
      "Retrieval-augmented generation",
      "AI agents",
      "Workflow automation",
      "Distributed systems",
      "Inventory management systems",
    ],
  };
}
