import { describe, expect, it } from "vitest";
import { cubicBezier, ease, sceneFrame } from "@/components/scene/choreography";

describe("easing", () => {
  it("matches the endpoints and is monotonic", () => {
    let prev = -1;
    for (let i = 0; i <= 100; i++) {
      const v = ease(i / 100);
      expect(v).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = v;
    }
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
  });
  it("linear bezier is identity", () => {
    const linear = cubicBezier(0, 0, 1, 1);
    for (const x of [0.1, 0.25, 0.5, 0.9]) expect(linear(x)).toBeCloseTo(x, 4);
  });
});

describe("scene frame as a pure function of progress", () => {
  it("rests on the photographic still at p = 0", () => {
    const f = sceneFrame(0);
    expect(f.stillOpacity).toBe(1);
    expect(f.canvasOpacity).toBe(0);
    expect(f.spread).toBe(0);
    expect(f.scan).toBeNull();
  });

  it("ends with the canvas gone and the HTML sheet fully usable at p = 1", () => {
    const f = sceneFrame(1);
    expect(f.canvasOpacity).toBe(0);
    expect(f.sheetReveal).toBe(1);
    expect(f.sheetInk).toBe(1);
    expect(f.sheet3dOpacity).toBe(0);
  });

  it("keeps the HTML sheet hidden while the 3D sheet is in flight (only one sheet at a time)", () => {
    for (const p of [0.66, 0.75, 0.85, 0.899]) {
      const f = sceneFrame(p);
      expect(f.sheetReveal).toBe(0);
      expect(f.sheet3dOpacity).toBe(1);
    }
  });

  it("only fades the 3D sheet once the flight is complete", () => {
    expect(sceneFrame(0.9).flight).toBe(1);
    expect(sceneFrame(0.97).sheet3dOpacity).toBe(0);
  });

  it("sweeps the scan line once, left to right, inside 0.30–0.65", () => {
    expect(sceneFrame(0.29).scan).toBeNull();
    expect(sceneFrame(0.4)!.scan!).toBeLessThan(sceneFrame(0.55)!.scan!);
    expect(sceneFrame(0.66).scan).toBeNull();
  });

  it("is deterministic and reversible", () => {
    const forward = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 0.95, 1].map((p) => sceneFrame(p));
    const backward = [1, 0.95, 0.9, 0.7, 0.5, 0.3, 0.1, 0].map((p) => sceneFrame(p)).reverse();
    expect(backward).toEqual(forward);
  });
});

describe("sceneFrame without the transfer (dark theme)", () => {
  const frame = (p: number) => sceneFrame(p, { transfer: false });

  it("keeps the opening identical: still → instrument, plates spread, scan", () => {
    for (const p of [0, 0.03, 0.2, 0.45]) {
      const a = sceneFrame(p);
      const b = frame(p);
      expect(b.stillOpacity).toBe(a.stillOpacity);
      expect(b.canvasOpacity).toBe(a.canvasOpacity);
      expect(b.spread).toBe(a.spread);
      expect(b.scan).toBe(a.scan);
    }
  });

  it("never flies or lands a sheet; the HTML invoice is complete throughout", () => {
    for (const p of [0, 0.5, 0.66, 0.8, 0.9, 0.95, 1]) {
      const f = frame(p);
      expect(f.flight).toBe(0);
      expect(f.edge).toBe(0);
      expect(f.drop).toBe(0);
      expect(f.marks).toBe(0);
      expect(f.unclip).toBe(0);
      expect(f.sheetReveal).toBe(1);
      expect(f.sheetInk).toBe(1);
    }
  });

  it("fades the instrument and its plate out together, inside the plate", () => {
    expect(frame(0.55).canvasOpacity).toBe(1);
    expect(frame(0.65).canvasOpacity).toBeGreaterThan(0);
    expect(frame(0.65).canvasOpacity).toBeLessThan(1);
    expect(frame(0.65).backdrop).toBeCloseTo(frame(0.65).canvasOpacity, 6);
    expect(frame(0.7).canvasOpacity).toBe(0);
    expect(frame(0.7).backdrop).toBe(0);
  });

  it("is deterministic and reversible", () => {
    const ps = [0, 0.1, 0.3, 0.5, 0.62, 0.66, 0.7, 0.9, 1];
    expect(ps.map(frame)).toEqual([...ps].reverse().map(frame).reverse());
  });
});
