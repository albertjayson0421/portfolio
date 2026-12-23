/**
 * TEST-ONLY sample products for fixture builds (PORTFOLIO_FIXTURE=one|few|ten).
 * Never imported by the production source. Names say "Fixture"; domains use
 * the reserved example.com / example.org (RFC 2606); media is synthetic
 * (scripts/make-fixture-media.mjs) and served to tests by request
 * interception, never from public/.
 */
import type { ProductMedia, ProductRecord } from "../../../src/content/products/types";

const DAY = "2026-12-20";

/** Synthetic media set under /fixtures/media/<slug>/ (intercepted in tests). */
export function fixtureMedia(slug: string, parts: { mobile?: boolean; loop?: boolean; tour?: boolean; poster?: boolean; checked?: boolean } = {}): ProductMedia {
  const { mobile = true, loop = true, tour = true, poster = true, checked = true } = parts;
  const base = `/fixtures/media/${slug}`;
  return {
    capturedOn: DAY,
    urlCheckedOn: checked ? DAY : undefined,
    poster: poster ? { src: `${base}/poster.jpg`, webp: `${base}/poster.webp`, width: 1920, height: 1080 } : undefined,
    loop: loop ? { mp4: `${base}/loop.mp4`, webm: `${base}/loop.webm`, width: 640, height: 360, durationSec: 7 } : undefined,
    tour: tour
      ? {
          mp4: `${base}/tour.mp4`,
          width: 1280,
          height: 720,
          durationSec: 8,
          transcript: ["0:00 — Fixture recording: test pattern, not a product.", "0:04 — The pattern continues to the end."],
        }
      : undefined,
    mobilePoster: mobile ? { src: `${base}/mobile-poster.jpg`, width: 390, height: 844 } : undefined,
    mobileTour: mobile
      ? { mp4: `${base}/mobile.mp4`, width: 390, height: 844, durationSec: 6, transcript: ["0:00 — Fixture phone recording: test pattern, not a product."] }
      : undefined,
  };
}

export const RECORDS: Record<string, ProductRecord> = {
  ledger: {
    slug: "fixture-ledger",
    name: "Fixture · Ledger console",
    permission: "public",
    role: "Led the build: data model, API and the reconciliation screens.",
    category: "Business systems",
    purpose: "Reconciles supplier invoices against deliveries for a finance team.",
    audience: "Finance teams at mid-size distributors",
    context: "Fixture employer",
    years: "2021–2022",
    team: "Team of 4",
    stack: { frontend: ["React", "TypeScript"], backend: ["Python", "Django"], data: ["PostgreSQL"], infra: ["AWS"] },
    outcome: "Fixture outcome: month-end close two days shorter.",
    clientPermission: true,
    domain: "ledger.example.com",
    url: "https://ledger.example.com/",
    story: {
      problem: "Fixture problem statement.",
      contribution: "Fixture contribution statement.",
      technology: "Fixture technology statement.",
      outcome: "Fixture outcome statement.",
    },
  },
  clinic: {
    slug: "fixture-clinic",
    name: "Fixture · Clinic booking site",
    permission: "public",
    role: "Built the booking flow and the CMS-backed pages.",
    category: "Websites",
    purpose: "Lets patients book appointments and read service pages.",
    years: "2020",
    stack: { frontend: ["Next.js", "React"], backend: ["Node.js"], infra: ["Vercel"] },
    domain: "clinic.example.org",
    url: "https://clinic.example.org/",
  },
  intake: {
    slug: "fixture-intake",
    name: "Fixture · Document intake",
    permission: "public",
    role: "Designed the extraction pipeline and the review queue.",
    category: "AI & automation",
    purpose: "Turns scanned forms into checked, structured records.",
    years: "2024–2025",
    stack: { frontend: ["React"], backend: ["Python", "FastAPI"], ai: ["OCR", "LLMs"], data: ["PostgreSQL"] },
    outcome: "Fixture outcome: review time down by half.",
    domain: "intake.example.com",
    url: "https://intake.example.com/",
  },
  storefront: {
    slug: "fixture-storefront",
    name: "Fixture · Storefront with subscriptions",
    permission: "public",
    role: "Built checkout, subscriptions and the order emails.",
    category: "Commerce",
    purpose: "Sells monthly boxes with recurring billing.",
    years: "2019",
    stack: { frontend: ["React"], backend: ["Node.js", "Stripe"], data: ["MongoDB"] },
    domain: "shop.example.net",
    url: "https://shop.example.net/",
  },
  field: {
    slug: "fixture-field",
    name: "Fixture · Field service app",
    permission: "public",
    role: "Owned the dispatch board and the offline sync.",
    category: "Business systems",
    purpose: "Schedules technicians and tracks jobs in the field.",
    years: "2022–2023",
    stack: { frontend: ["React", "TypeScript"], backend: ["Node.js"], data: ["PostgreSQL", "Redis"], infra: ["AWS"] },
    domain: "field.example.com",
    url: "https://field.example.com/",
  },
  assistant: {
    // Anonymous permission: text only — no domain, link, screen or recording.
    slug: "fixture-assistant",
    name: "Fixture · Support assistant for a retailer",
    permission: "anonymous",
    role: "Built the retrieval layer and the hand-off to human agents.",
    category: "AI & automation",
    purpose: "Answers order questions and hands hard ones to a person.",
    years: "2025",
    stack: { backend: ["Python"], ai: ["RAG", "LLMs"] },
    domain: "should-not-appear.example.com",
    url: "https://should-not-appear.example.com/",
  },
  analytics: {
    slug: "fixture-analytics",
    name: "Fixture · Analytics SaaS",
    permission: "public",
    role: "Built the reporting API and the dashboard shell.",
    category: "SaaS platforms",
    purpose: "Shows sales teams where their pipeline stalls.",
    years: "2023–2025",
    stack: { frontend: ["Next.js", "React", "TypeScript"], backend: ["Python", "FastAPI"], data: ["PostgreSQL"], infra: ["AWS", "Docker"] },
    domain: "analytics.example.com",
    url: "https://analytics.example.com/",
  },
  marketing: {
    // No recordings at all: a text panel with a neutral slate, no Watch button.
    slug: "fixture-marketing",
    name: "Fixture · Marketing site",
    permission: "public",
    role: "Built the site and its page builder.",
    category: "Websites",
    purpose: "Presents a consultancy's services.",
    stack: { frontend: ["Astro"] },
    domain: "marketing.example.org",
    url: "https://marketing.example.org/",
  },
  inventory: {
    // Poster declared but its file is missing: the "Preview unavailable" state.
    slug: "fixture-inventory",
    name: "Fixture · Inventory sync",
    permission: "public",
    role: "Wrote the sync workers and the stock ledger.",
    category: "Business systems",
    purpose: "Keeps stock counts in step across three sales channels.",
    years: "2018–2019",
    stack: { backend: ["PHP", "Laravel"], data: ["MySQL"] },
    domain: "stock.example.net",
    url: "https://stock.example.net/",
  },
  learning: {
    // No stack supplied: excluded from every technology match.
    slug: "fixture-learning",
    name: "Fixture · Learning platform with a deliberately long product name for wrapping",
    permission: "public",
    role: "Built course authoring and progress tracking.",
    category: "SaaS platforms",
    purpose: "Runs internal training for a large workforce.",
    domain: "learn.example.com",
    url: "https://learn.example.com/",
  },
  unpublishable: {
    // Missing contribution: must never render.
    slug: "fixture-unpublishable",
    name: "Fixture · Should never appear",
    permission: "public",
    role: "",
    category: "Websites",
  },
};

export const MEDIA: Record<string, ProductMedia> = {
  "fixture-ledger": fixtureMedia("fixture-ledger"),
  "fixture-clinic": fixtureMedia("fixture-clinic"),
  "fixture-intake": fixtureMedia("fixture-intake", { mobile: false }),
  "fixture-storefront": fixtureMedia("fixture-storefront"),
  "fixture-field": fixtureMedia("fixture-field", { checked: false }),
  "fixture-assistant": fixtureMedia("fixture-assistant"),
  "fixture-analytics": fixtureMedia("fixture-analytics"),
  "fixture-inventory": fixtureMedia("fixture-inventory", { loop: false, tour: false, mobile: false }),
  "fixture-learning": fixtureMedia("fixture-learning"),
};

/** Slugs whose files the media generator must skip (to exercise error states). */
export const BROKEN_FILES = ["fixture-inventory/poster.jpg", "fixture-inventory/poster.webp"];
