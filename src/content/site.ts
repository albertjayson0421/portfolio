/**
 * Site-wide facts. The booking destination is stored exactly once, here, and
 * every "Book a meeting" link imports it.
 */
export const BOOKING_URL = "https://calendar.app.google/xxRcKQMLkMdGdUnH9";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const person = {
  fullName: "Albert Jayson Dinglasan Arguelles",
  displayName: "Albert Arguelles",
  givenName: "Albert Jayson",
  familyName: "Arguelles",
  role: "Staff Full Stack & AI Automation Engineer",
  region: "Pampanga",
  country: "Philippines",
  countryCode: "PH",
  location: "Pampanga, Philippines",
  timezone: "UTC+8",
  email: "albertjayson0421@gmail.com",
  linkedin: "https://linkedin.com/in/albert-jayson-arguelles-8b26ba44a",
  linkedinLabel: "linkedin.com/in/albert-jayson-arguelles-8b26ba44a",
  /** v1 statement; the v2 home uses PITCH. */
  statement: "I build software that reads documents, finds answers and knows when to ask a person.",
  closingQuestion: "What are you building next?",
  description:
    "Staff Full Stack & AI Automation Engineer in Pampanga, Philippines. Software products, from the interface to the systems behind them.",
} as const;

/** v2 editorial pitch (handoff/DESIGN.md v2) — not a claim of specific ownership. */
export const PITCH = "I build and evolve software products, from the interface to the systems behind them.";

/** Small-screen menu (v2 destinations). */
export const MENU_LINKS = [
  { href: "/#work", label: "Work" },
  { href: "/work", label: "Rundown" },
  { href: "/lab", label: "Lab" },
  { href: "/#experience", label: "Experience" },
  { href: "/#contact", label: "Contact" },
  { href: "/resume", label: "Résumé" },
] as const;

/** Chapters of the Lab page (its chapter rail). */
export const LAB_CHAPTERS = [
  { id: "intro", number: "01", label: "Instrument" },
  { id: "demo", number: "02", label: "Invoice" },
  { id: "search", number: "03", label: "Search" },
  { id: "inventory", number: "04", label: "Inventory" },
] as const;

/** v1 home chapters (kept for reference; the v2 home has no chapter rail). */
export const chapters = [
  { id: "intro", number: "01", label: "Intro" },
  { id: "demo", number: "02", label: "The test" },
  { id: "work", number: "03", label: "Work" },
  { id: "experience", number: "04", label: "Experience" },
  { id: "contact", number: "05", label: "Contact" },
] as const;
