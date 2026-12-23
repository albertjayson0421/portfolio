import { describe, expect, it } from "vitest";
import {
  SAMPLE_QUESTIONS,
  highlightSegments,
  sampleIndex,
  search,
  stem,
  tokenize,
} from "@/lib/retrieval";

describe("tokenizer", () => {
  it("stems common inflections to the same root", () => {
    expect(stem("approves")).toBe(stem("approved"));
    expect(stem("claims")).toBe(stem("claim"));
    expect(stem("suppliers")).toBe(stem("supplier"));
  });
  it("drops stopwords", () => {
    expect(tokenize("Who approves a new supplier?")).toEqual(["approv", "new", "supplier"]);
  });
});

describe("retrieval over the sample corpus", () => {
  for (const q of SAMPLE_QUESTIONS.filter((x) => x.expect === "answered")) {
    it(`answers "${q.text}" from ${q.expectPassageId}`, () => {
      const result = search(sampleIndex(), q.text);
      expect(result.status).toBe("answered");
      expect(result.best?.passage.id).toBe(q.expectPassageId);
    });
  }

  it("refuses to answer a question the corpus has no evidence for", () => {
    const q = SAMPLE_QUESTIONS.find((x) => x.expect === "insufficient");
    expect(q).toBeDefined();
    const result = search(sampleIndex(), q!.text);
    expect(result.status).toBe("insufficient");
    expect(result.explanation).toMatch(/Not enough evidence/);
  });

  it("treats a question with no overlap as insufficient", () => {
    const result = search(sampleIndex(), "Quarterly revenue forecast for Mars colony");
    expect(result.status).toBe("insufficient");
  });

  it("reports an empty query separately", () => {
    expect(search(sampleIndex(), "the and of").status).toBe("empty-query");
  });

  it("highlights the matched words in a passage", () => {
    const result = search(sampleIndex(), "Who approves a new supplier?");
    const segments = highlightSegments(result.best!.passage.text, result.terms);
    const hits = segments.filter((s) => s.hit).map((s) => s.text.toLowerCase());
    expect(hits).toEqual(expect.arrayContaining(["approves", "new", "supplier"]));
  });
});
