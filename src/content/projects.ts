/**
 * Typed content manifest for the work index and case studies.
 *
 * Every historical statement here is backed by a line on the public résumé.
 * Private source references (file, page, open questions) live outside the app
 * in handoff/CLAIMS.md and are never bundled.
 *
 * Section `basis`:
 *  - "record"          → a historical fact from the résumé.
 *  - "reconstruction"  → a choice made in this site's interactive example; it
 *                        illustrates the idea and is not a claim about any
 *                        employer's or client's system.
 *
 * Video lives in ./media.json (one entry per slug). To add real footage,
 * update that entry — no layout code changes. See README → "Adding a video".
 */
import type { ArtKey } from "./art";
import mediaJson from "./media.json";

export type PublicationStatus = "published" | "draft";
export type Basis = "record" | "reconstruction";
export type DemoKind = "invoice" | "search" | "inventory";

export interface Employer {
  name: string;
  role: string;
  period: string;
  location: string;
}

export interface Section {
  heading: string;
  basis: Basis;
  body: string[];
}

export interface Chapter {
  start: number;
  title: string;
  /** One sentence describing the step, shown beside the player at 16px+. */
  summary?: string;
}

export interface VideoEntry {
  /** "recording" = original footage; "reconstruction" = recorded from a local demo. */
  kind: "recording" | "reconstruction";
  title: string;
  poster: string;
  posterWebp?: string;
  preview?: { mp4: string; webm?: string; durationSec: number };
  full: { mp4: string; webm?: string };
  durationSec: number;
  width: number;
  height: number;
  /** WebVTT text-description track (the clips have no audio). */
  descriptions?: string;
  chaptersVtt?: string;
  captions?: string;
  chapters: Chapter[];
  transcript: string[];
  note: string;
}

export interface WalkthroughStep {
  title: string;
  body: string;
  /** The drawing's focal step (e.g. where an agent run pauses). */
  focal?: boolean;
}

/** How a case study's opening presents its verified figures. */
export type Motif = "validation" | "evidence" | "ledger" | "gate" | "layers";

export interface OutcomeFact {
  label: string;
  value: string;
}

export interface Project {
  slug: string;
  index: string;
  title: string;
  shortTitle: string;
  employer: Employer;
  featured: boolean;
  status: PublicationStatus;
  /** One sentence. */
  problem: string;
  contribution: string;
  /** One scoped result, verbatim in substance from the résumé. */
  result: string;
  stack: string[];
  art: ArtKey | null;
  demo?: { kind: DemoKind; label: string };
  walkthrough?: { title: string; intro: string; steps: WalkthroughStep[] };
  /** Public URL of a live product, only when one can be shown. */
  liveProductUrl?: string;
  outcome: string;
  /** Visual form of the opening: paper/validation, passage/evidence, ledger, gate, layers. */
  motif: Motif;
  /** The opening's figures, each a résumé statement (kept separate, never combined). */
  outcomeFacts: OutcomeFact[];
  /** Verbatim résumé phrase for the "evidence" opening; [[…]] marks the figures. */
  outcomeQuote?: string;
  sections: Section[];
  verifiedResults: string[];
}

const AZUMO: Employer = {
  name: "Azumo",
  role: "Staff Full Stack & AI Automation Engineer",
  period: "2023–2026",
  location: "San Francisco, CA, US",
};

const WEBDADDY: Employer = {
  name: "WEBDADDY",
  role: "Full Stack & AI Automation Engineer",
  period: "2018–2022",
  location: "Singapore",
};

export const projects: Project[] = [
  {
    slug: "document-processing",
    index: "01",
    title: "Document processing with automated validation",
    shortTitle: "Document processing",
    employer: AZUMO,
    featured: true,
    status: "published",
    problem:
      "Fields locked in scans and PDFs had to reach business systems without anyone retyping them, and without a misread number slipping through.",
    contribution:
      "I built AI-powered document processing pipelines that combine OCR, LLMs, structured outputs and automated validation.",
    result: "120,000+ documents a month at 97% field extraction accuracy.",
    stack: ["OCR", "LLMs", "Structured outputs", "Automated validation"],
    art: "document",
    demo: { kind: "invoice", label: "Try the invoice demo" },
    outcome: "120,000+ documents processed every month at 97% field extraction accuracy.",
    motif: "validation",
    outcomeFacts: [
      { label: "Documents processed per month", value: "120,000+" },
      { label: "Field extraction accuracy", value: "97%" },
    ],
    sections: [
      {
        heading: "Constraint",
        basis: "reconstruction",
        body: [
          "In the reconstruction, a wrong amount must never reach the next system silently. Every printed total is recomputed from its line items before anything moves.",
        ],
      },
      {
        heading: "My role and the team’s",
        basis: "record",
        body: [
          "I built the pipelines while working as Staff Full Stack & AI Automation Engineer at Azumo, where I also led platform architecture and mentored 12+ engineers.",
          "Client names, document types and team composition for this work are not published here.",
        ],
      },
      {
        heading: "Design decision",
        basis: "record",
        body: [
          "On the record: OCR and LLM structured outputs extract the fields, and automated validation checks them before they are used.",
        ],
      },
      {
        heading: "Design decision in the demo",
        basis: "reconstruction",
        body: [
          "Extraction and checking stay separate, so a failed check can point at the exact source field: the printed total, or the invoice ID.",
        ],
      },
      {
        heading: "Tradeoff",
        basis: "reconstruction",
        body: [
          "Pausing on an uncertain amount costs a reviewer a minute. Letting it through costs a correction downstream and some trust in the numbers. The demo pauses.",
        ],
      },
      {
        heading: "Failure handling",
        basis: "reconstruction",
        body: [
          "A total that disagrees with its lines goes to review, with the printed field highlighted and the difference computed. A repeated invoice ID gets its own hold, even when the totals agree. A reviewer’s correction reruns the same checks.",
        ],
      },
    ],
    verifiedResults: [
      "120,000+ documents processed monthly",
      "97% field extraction accuracy",
    ],
  },
  {
    slug: "enterprise-search",
    index: "02",
    title: "Enterprise search across 500,000+ documents",
    shortTitle: "Enterprise search",
    employer: AZUMO,
    featured: true,
    status: "published",
    problem: "Finding the passage that actually answers a question in a large private document collection took too long.",
    contribution:
      "I engineered enterprise RAG pipelines using Pinecone, pgvector, embeddings and semantic search.",
    result: "Retrieval across 500,000+ documents, with information retrieval time down 80%.",
    stack: ["RAG", "Pinecone", "pgvector", "Embeddings", "Semantic search"],
    art: "search",
    demo: { kind: "search", label: "Try the search demo" },
    outcome: "Intelligent retrieval across 500,000+ documents, cutting information retrieval time by 80%.",
    motif: "evidence",
    outcomeQuote:
      "…enabling intelligent retrieval across [[500,000+ documents]] and reducing information retrieval time by [[80%]].",
    outcomeFacts: [
      { label: "Documents in the retrieval index", value: "500,000+" },
      { label: "Information retrieval time", value: "−80%" },
    ],
    sections: [
      {
        heading: "Constraint",
        basis: "reconstruction",
        body: [
          "An answer is only useful if you can see where it came from. The demo shows the passage behind every answer, and says so when it has nothing to show.",
        ],
      },
      {
        heading: "My role and the team’s",
        basis: "record",
        body: [
          "I engineered the RAG pipelines at Azumo. The document owners, users and team composition are not published here.",
        ],
      },
      {
        heading: "Design decision",
        basis: "record",
        body: ["On the record: retrieval combined embeddings and semantic search, backed by Pinecone and pgvector."],
      },
      {
        heading: "Design decision in the demo",
        basis: "reconstruction",
        body: [
          "The demo ranks a tiny fictional corpus with BM25 so it runs instantly in your browser. It stands in for semantic retrieval; it is not a copy of it.",
        ],
      },
      {
        heading: "Tradeoff",
        basis: "reconstruction",
        body: [
          "A strict evidence gate turns away some questions a person could answer by reasoning. A visible “not enough evidence” is cheaper than a confident wrong answer.",
        ],
      },
      {
        heading: "Failure handling",
        basis: "reconstruction",
        body: [
          "When the best passage scores low or covers too little of the question, the demo withholds an answer, shows the closest passage and explains why it fell short.",
        ],
      },
    ],
    verifiedResults: [
      "Intelligent retrieval across 500,000+ documents",
      "Information retrieval time reduced by 80%",
    ],
  },
  {
    slug: "inventory-operations",
    index: "03",
    title: "Inventory operations at transaction scale",
    shortTitle: "Inventory operations",
    employer: WEBDADDY,
    featured: true,
    status: "published",
    problem: "Stock levels had to stay right while orders, receipts and syncs arrived from many connected systems.",
    contribution:
      "I developed enterprise inventory management platforms and the APIs that connected them to 18+ ERP, CRM and warehouse systems.",
    result: "Platforms supporting 22,000+ transactions a day.",
    stack: ["Python", "Django", "Laravel", "Node.js", "Vue.js", "TypeScript", "RabbitMQ", "Celery", "Redis"],
    art: "inventory",
    demo: { kind: "inventory", label: "Try the duplicate-receipt demo" },
    outcome: "Enterprise inventory platforms supporting 22,000+ daily transactions.",
    motif: "ledger",
    outcomeFacts: [
      { label: "Daily transactions supported", value: "22,000+" },
      { label: "Hours saved weekly (procurement, reconciliation, reporting)", value: "45+" },
    ],
    sections: [
      {
        heading: "Constraint",
        basis: "reconstruction",
        body: [
          "In the reconstruction, a goods receipt can arrive more than once: a retry, a resend, two workers at the same moment. Stock must rise only once.",
        ],
      },
      {
        heading: "My role and the team’s",
        basis: "record",
        body: [
          "Full Stack & AI Automation Engineer at WEBDADDY in Singapore. I developed the platforms and their integrations; team composition and clients are not published here.",
        ],
      },
      {
        heading: "Design decision",
        basis: "record",
        body: [
          "On the record: REST and GraphQL APIs integrated 18+ enterprise systems, and asynchronous processing ran on RabbitMQ, Celery and Redis.",
        ],
      },
      {
        heading: "Design decision in the demo",
        basis: "reconstruction",
        body: ["Every receipt carries its receipt number as a key, so applying the same receipt twice is harmless."],
      },
      {
        heading: "Tradeoff",
        basis: "reconstruction",
        body: [
          "Remembering applied keys costs storage and one lookup per receipt. Double-counted stock costs a stock-take and the warehouse’s trust in the numbers.",
        ],
      },
      {
        heading: "Failure handling",
        basis: "reconstruction",
        body: [
          "A repeated receipt is written to the ledger as ignored, with stock unchanged, so the retry stays visible instead of silent.",
        ],
      },
    ],
    verifiedResults: [
      "Inventory platforms supporting 22,000+ daily transactions",
      "Procurement, inventory reconciliation and reporting automation saving 45+ hours weekly",
      "REST and GraphQL APIs integrating 18+ enterprise systems, including ERP, CRM and warehouse management",
      "850,000+ monthly background jobs at 99.95% uptime on RabbitMQ, Celery and Redis",
    ],
  },
  {
    slug: "workflow-agents",
    index: "04",
    title: "AI agents for business workflows",
    shortTitle: "Workflow agents",
    employer: AZUMO,
    featured: false,
    status: "published",
    problem: "Complex business workflows needed a person to step in far too often.",
    contribution:
      "I designed and deployed production AI agents with OpenAI, Claude, LangChain and LangGraph, and built workflow automation with n8n, Make, Python and webhooks.",
    result: "Manual intervention down 75%, saving 1,800+ engineering and operational hours a year.",
    stack: ["OpenAI", "Claude", "LangChain", "LangGraph", "n8n", "Make", "Python", "Webhooks"],
    art: null,
    walkthrough: {
      title: "An agent with an approval gate",
      intro:
        "An illustrated pattern for agent automation. It shows the shape of the idea, not a specific client system.",
      steps: [
        { title: "Trigger", body: "A webhook, schedule or message starts a run with the request attached." },
        { title: "Plan", body: "The model reads the request and proposes the next step as structured output." },
        { title: "Act through tools", body: "Each step calls a named tool or API. Nothing runs that is not a declared tool." },
        {
          title: "Gate",
          body: "Steps that move money, send messages or change records wait for a person to approve.",
          focal: true,
        },
        { title: "Record", body: "Every step, input and approval is logged, so a run can be replayed and audited." },
      ],
    },
    outcome: "Production AI agents that cut manual intervention by 75%, saving 1,800+ hours a year.",
    motif: "gate",
    outcomeFacts: [
      { label: "Manual intervention", value: "−75%" },
      { label: "Engineering and operational hours saved per year", value: "1,800+" },
    ],
    sections: [
      {
        heading: "My role and the team’s",
        basis: "record",
        body: [
          "At Azumo I designed and deployed the agents and built end-to-end workflow automation. Clients and team composition are not published here.",
        ],
      },
      {
        heading: "What the walkthrough shows",
        basis: "reconstruction",
        body: [
          "A run that plans, acts through declared tools and stops at a gate before anything irreversible. It illustrates the pattern; it does not describe a specific deployment.",
        ],
      },
    ],
    verifiedResults: [
      "Manual intervention reduced by 75%; 1,800+ engineering and operational hours saved annually",
      "Workflow automation integrating 35+ business applications across CRM, ERP, finance and customer support",
    ],
  },
  {
    slug: "saas-platform",
    index: "05",
    title: "A cloud-native AI SaaS platform",
    shortTitle: "Platform scale",
    employer: AZUMO,
    featured: false,
    status: "published",
    problem: "An AI-powered SaaS platform had to stay fast and available for tens of thousands of daily users.",
    contribution:
      "I led the architecture and development of the platform, with Python, FastAPI, Django, Node.js, TypeScript, React and Next.js.",
    result: "35,000+ daily active users and 2.5M+ API requests a day.",
    stack: ["Python", "FastAPI", "Django", "Node.js", "TypeScript", "React", "Next.js", "Kafka", "RabbitMQ", "AWS", "Kubernetes"],
    art: null,
    walkthrough: {
      title: "Where load goes",
      intro:
        "An illustrated layering of the technologies named on the résumé. It is a reading aid, not the platform’s exact topology.",
      steps: [
        { title: "Clients", body: "React and Next.js applications call the platform’s APIs." },
        { title: "APIs", body: "REST and GraphQL services in Python (FastAPI, Django) and Node.js." },
        { title: "Messaging", body: "Kafka and RabbitMQ move work between distributed services." },
        { title: "Data", body: "PostgreSQL, MongoDB and Redis, with partitioning, indexing and caching." },
        { title: "Operations", body: "AWS, Docker, Kubernetes and Terraform, observed with OpenTelemetry, Prometheus, Grafana and Datadog." },
      ],
    },
    outcome: "A cloud-native, AI-powered SaaS platform serving 35,000+ daily active users and 2.5M+ API requests a day.",
    motif: "layers",
    outcomeFacts: [
      { label: "Daily active users", value: "35,000+" },
      { label: "API requests per day", value: "2.5M+" },
    ],
    sections: [
      {
        heading: "My role and the team’s",
        basis: "record",
        body: [
          "I led the platform’s architecture and development at Azumo, set architectural standards and mentored 12+ engineers. Product details and clients are not published here.",
        ],
      },
      {
        heading: "What the walkthrough shows",
        basis: "reconstruction",
        body: [
          "Layers drawn from the technologies on the résumé, to make the stack easy to scan. It is not a diagram of the production system.",
        ],
      },
    ],
    verifiedResults: [
      "35,000+ daily active users; 2.5M+ API requests daily",
      "Distributed microservices: throughput up 65%, API latency down 42%, 99.99% availability",
      "Centralised observability: mean time to recovery down 55%",
      "Cloud infrastructure and CI/CD: deployment cycles 72% faster, infrastructure costs down 33%",
    ],
  },
];

/* ------------------------------------------------------------------ */

const media = mediaJson as Record<string, VideoEntry | undefined>;

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function publishedProjects(): Project[] {
  return projects.filter((p) => p.status === "published");
}

export function featuredProjects(): Project[] {
  return publishedProjects().filter((p) => p.featured);
}

export function nextProject(slug: string): Project {
  const list = publishedProjects();
  const i = list.findIndex((p) => p.slug === slug);
  return list[(i + 1) % list.length];
}

/** Manifest entry for a project's video, if one is declared. */
export function videoEntry(slug: string): VideoEntry | undefined {
  return media[slug];
}

export function demoHref(project: Project): string | null {
  if (!project.demo) return null;
  return project.demo.kind === "invoice" ? "/#demo" : `/work/${project.slug}#try`;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
