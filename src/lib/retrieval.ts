/**
 * Retrieval used by the enterprise-search reconstruction.
 *
 * A deliberately small, inspectable ranker: BM25 over a fictional corpus of
 * short passages, plus an evidence gate. The gate refuses to answer when the
 * best passage is weak (low score) or covers too few of the question's terms.
 * Everything runs locally; no language model or external service is called.
 */

export interface Passage {
  id: string;
  docId: string;
  docTitle: string;
  section: string;
  text: string;
}

export interface ScoredPassage {
  passage: Passage;
  score: number;
  /** Query terms (stemmed) found in this passage. */
  matched: string[];
  /** matched.length / query terms */
  coverage: number;
}

export type RetrievalStatus = "answered" | "insufficient" | "empty-query";

export interface RetrievalResult {
  status: RetrievalStatus;
  query: string;
  terms: string[];
  /** Top candidates, best first (max 3). */
  candidates: ScoredPassage[];
  best: ScoredPassage | null;
  /** Why the gate decided what it decided. */
  explanation: string;
}

export const EVIDENCE_THRESHOLDS = {
  /** Minimum BM25 score for the best passage. */
  minScore: 2.2,
  /** Minimum share of the question's terms the passage must contain. */
  minCoverage: 0.6,
} as const;

const STOPWORDS = new Set(
  (
    "a about after all also an and any are as at be been before by can could did do does doing " +
    "for from had has have how i if in into is it its me my of on or our should so than that the " +
    "their them then there these they this to up us was we were what when where which while who " +
    "whom why will with would you your much many get got need needs long"
  ).split(" "),
);

/** Light stemmer: enough to match "approves"/"approved", "claims"/"claim". */
export function stem(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith("es") && !w.endsWith("ses")) w = w.slice(0, -1);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  if (w.length > 4 && w.endsWith("e")) w = w.slice(0, -1);
  return w;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map(stem);
}

interface IndexedPassage {
  passage: Passage;
  tf: Map<string, number>;
  length: number;
}

export interface SearchIndex {
  passages: IndexedPassage[];
  df: Map<string, number>;
  avgLength: number;
}

export function buildIndex(passages: readonly Passage[]): SearchIndex {
  const indexed: IndexedPassage[] = passages.map((passage) => {
    const tokens = tokenize(`${passage.docTitle} ${passage.text}`);
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    return { passage, tf, length: tokens.length };
  });
  const df = new Map<string, number>();
  for (const p of indexed) for (const term of p.tf.keys()) df.set(term, (df.get(term) ?? 0) + 1);
  const avgLength = indexed.reduce((s, p) => s + p.length, 0) / Math.max(indexed.length, 1);
  return { passages: indexed, df, avgLength };
}

const K1 = 1.2;
const B = 0.75;

export function search(index: SearchIndex, query: string): RetrievalResult {
  const terms = Array.from(new Set(tokenize(query)));
  if (terms.length === 0) {
    return {
      status: "empty-query",
      query,
      terms,
      candidates: [],
      best: null,
      explanation: "Type or choose a question with at least one meaningful word.",
    };
  }

  const N = index.passages.length;
  const scored: ScoredPassage[] = index.passages.map((p) => {
    let score = 0;
    const matched: string[] = [];
    for (const term of terms) {
      const f = p.tf.get(term) ?? 0;
      if (f === 0) continue;
      matched.push(term);
      const df = index.df.get(term) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      score += idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * p.length) / index.avgLength)));
    }
    return { passage: p.passage, score, matched, coverage: matched.length / terms.length };
  });

  const candidates = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.coverage - a.coverage)
    .slice(0, 3);
  const best = candidates[0] ?? null;

  if (!best) {
    return {
      status: "insufficient",
      query,
      terms,
      candidates,
      best,
      explanation: "No passage in the sample corpus shares a meaningful word with this question.",
    };
  }

  const strongEnough = best.score >= EVIDENCE_THRESHOLDS.minScore;
  const coversEnough = best.coverage >= EVIDENCE_THRESHOLDS.minCoverage;
  const pct = Math.round(best.coverage * 100);

  if (strongEnough && coversEnough) {
    return {
      status: "answered",
      query,
      terms,
      candidates,
      best,
      explanation: `Best passage covers ${best.matched.length} of ${terms.length} question terms (${pct}%) with score ${best.score.toFixed(
        2,
      )}, above both thresholds.`,
    };
  }

  const why: string[] = [];
  if (!coversEnough)
    why.push(
      `covers only ${best.matched.length} of ${terms.length} question terms (${pct}%, needs ${Math.round(
        EVIDENCE_THRESHOLDS.minCoverage * 100,
      )}%)`,
    );
  if (!strongEnough)
    why.push(`scores ${best.score.toFixed(2)} (needs ${EVIDENCE_THRESHOLDS.minScore.toFixed(2)})`);
  return {
    status: "insufficient",
    query,
    terms,
    candidates,
    best,
    explanation: `The closest passage ${why.join(" and ")}. Not enough evidence to answer.`,
  };
}

/** Splits text into segments, marking words whose stem is in `terms`. */
export function highlightSegments(text: string, terms: readonly string[]) {
  const set = new Set(terms);
  const parts = text.split(/(\s+|[.,;:()“”"!?—–-]+)/);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      const normalized = part.toLowerCase().replace(/[’']/g, "");
      const isWord = /^[a-z0-9]+$/.test(normalized);
      const hit = isWord && !STOPWORDS.has(normalized) && set.has(stem(normalized));
      return { text: part, hit };
    });
}

/* ------------------------------------------------------------------ */
/* Fictional sample corpus                                             */
/* ------------------------------------------------------------------ */

export const SAMPLE_CORPUS: readonly Passage[] = [
  {
    id: "EXP-3-2.1",
    docId: "EXP-3",
    docTitle: "Expense policy",
    section: "§2.1 Deadlines",
    text: "Submit expense claims within 30 days of the expense date. Claims older than 30 days need written approval from your department head.",
  },
  {
    id: "EXP-3-2.4",
    docId: "EXP-3",
    docTitle: "Expense policy",
    section: "§2.4 Receipts",
    text: "Attach an itemised receipt to any single expense above ₱1,000. Card statements alone are not accepted as receipts.",
  },
  {
    id: "EXP-3-3.2",
    docId: "EXP-3",
    docTitle: "Expense policy",
    section: "§3.2 Travel booking",
    text: "Book domestic travel through the travel desk at least seven days ahead when possible, and choose the lowest reasonable fare.",
  },
  {
    id: "SUP-1-1",
    docId: "SUP-1",
    docTitle: "Supplier onboarding",
    section: "§1 Documents",
    text: "Every new supplier provides a signed accreditation form and a tax registration certificate before the first purchase order is issued.",
  },
  {
    id: "SUP-1-2",
    docId: "SUP-1",
    docTitle: "Supplier onboarding",
    section: "§2 Approval",
    text: "Finance approves a new supplier only after procurement verifies the supplier's bank details by phone with a known contact.",
  },
  {
    id: "SUP-1-3",
    docId: "SUP-1",
    docTitle: "Supplier onboarding",
    section: "§3 Reviews",
    text: "Procurement reviews each active supplier every twelve months, including delivery performance and any open disputes.",
  },
  {
    id: "RET-2-1",
    docId: "RET-2",
    docTitle: "Returns handling",
    section: "§1 Damaged goods",
    text: "Report damaged goods within seven days of delivery, with photos of the item and the outer packaging.",
  },
  {
    id: "RET-2-2",
    docId: "RET-2",
    docTitle: "Returns handling",
    section: "§2 Credits",
    text: "Approved returns are credited to the customer account within fourteen days of the warehouse receiving the item.",
  },
  {
    id: "SAF-4-1",
    docId: "SAF-4",
    docTitle: "Warehouse safety",
    section: "§1 Forklifts",
    text: "Forklift operators carry a current certification card. Cards are renewed every two years after a practical assessment.",
  },
  {
    id: "SAF-4-2",
    docId: "SAF-4",
    docTitle: "Warehouse safety",
    section: "§2 Aisles",
    text: "Keep every aisle clear to a width of at least one metre, and report blocked fire exits to the shift lead immediately.",
  },
  {
    id: "ITA-1-1",
    docId: "ITA-1",
    docTitle: "System access",
    section: "§1 Requests",
    text: "Request access to the finance system through the service desk; the system owner approves each request.",
  },
  {
    id: "ITA-1-2",
    docId: "ITA-1",
    docTitle: "System access",
    section: "§2 Inactive accounts",
    text: "Accounts with no sign-in for ninety days are disabled automatically and must be requested again.",
  },
];

export interface SampleQuestion {
  id: string;
  text: string;
  /** Expected outcome, used by tests and the capture script. */
  expect: RetrievalStatus;
  expectPassageId?: string;
}

export const SAMPLE_QUESTIONS: readonly SampleQuestion[] = [
  {
    id: "q-expense",
    text: "How many days do I have to submit an expense claim?",
    expect: "answered",
    expectPassageId: "EXP-3-2.1",
  },
  {
    id: "q-supplier",
    text: "Who approves a new supplier?",
    expect: "answered",
    expectPassageId: "SUP-1-2",
  },
  {
    id: "q-damaged",
    text: "When must damaged goods be reported?",
    expect: "answered",
    expectPassageId: "RET-2-1",
  },
  {
    id: "q-budget",
    text: "What is the travel budget for the 2027 leadership offsite?",
    expect: "insufficient",
  },
];

let cachedIndex: SearchIndex | null = null;
export function sampleIndex(): SearchIndex {
  cachedIndex ??= buildIndex(SAMPLE_CORPUS);
  return cachedIndex;
}
