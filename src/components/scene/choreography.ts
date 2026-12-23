/**
 * The scroll choreography as pure functions of normalized progress p ∈ [0, 1].
 * Nothing here depends on time, so scrolling backwards, jumping to an anchor
 * or reloading mid-page always produces the same frame (DESIGN.md: "All
 * properties are functions of p, not independent timelines").
 *
 *   0.00–0.30  plates move apart (plate 3 fixed; plates 2 and 1 slide 7% and
 *              14% of plate width toward the entry side, so all stay on the bed)
 *   0.30–0.65  one warm scan line crosses the sheet; camera tilts 5° down
 *   0.65–0.90  sheet lifts, turns to face the camera, flies to the HTML sheet;
 *              the bed and plates recede
 *   0.90–1.00  sheet is aligned; blank 3D sheet fades over the identical HTML
 *              sheet, then the HTML text fades in. At p = 1 the canvas is gone.
 */

/** CSS-style cubic-bezier easing, solved with Newton–Raphson + bisection. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) return sampleY(t);
      const d = slopeX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 30; i++) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
}

/** Codex token motion.ease: cubic-bezier(0.22, 1, 0.36, 1). */
export const ease = cubicBezier(0.22, 1, 0.36, 1);
/** Symmetric ease for the flight, so the sheet arrives without overshoot. */
export const easeInOut = cubicBezier(0.65, 0, 0.35, 1);

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const segment = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export function smoothstep(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const PHASE = {
  spread: [0, 0.3],
  scan: [0.3, 0.65],
  transfer: [0.65, 0.9],
  land: [0.9, 1],
} as const;

/**
 * Plate offsets along their shared normal, as fractions of plate width, per
 * plate from the entry side. DESIGN.md asked for 0/8/16%; with the plate size
 * solved from the hero still, 14/7/0% keeps every plate on the bed and clear
 * of the registration pin while giving a larger absolute spread than before.
 */
export const PLATE_SPREAD = [0.14, 0.07, 0] as const;

export interface SceneFrame {
  /** 0→1 eased spread of the plates. */
  spread: number;
  /** 0→1 position of the scan line across the sheet; null when hidden. */
  scan: number | null;
  scanOpacity: number;
  /** 0→1 camera tilt toward top-down (+5°). */
  tilt: number;
  /** 0→1 eased flight of the sheet to the HTML rect. */
  flight: number;
  /** Vertical lift arc during the flight (0 at both ends). */
  lift: number;
  /** 0→1 recession and fade of bed + plates. */
  recede: number;
  /** 0→1 blend from the lit sheet to the flat, unlit sheet. */
  flatten: number;
  /** Opacity of the flat 3D sheet during landing (1→0 over 0.90–0.93). */
  sheet3dOpacity: number;
  /** Perimeter that keeps the travelling sheet legible (gone before landing). */
  edge: number;
  /** 3D drop shadow; hands over to the HTML sheet's shadow (sheetShadow). */
  drop: number;
  /** Warm studio backdrop behind the instrument (matches the photograph's). */
  backdrop: number;
  /** 0 → canvas clipped to the photo's plate (dark theme), 1 → unclipped. */
  unclip: number;
  /** Opacity of the photographic still layered in the fixed stage. */
  stillOpacity: number;
  /** Opacity of the WebGL canvas. */
  canvasOpacity: number;
  /** HTML sheet: backdrop visible (0 or 1), text opacity, shadow opacity. */
  sheetReveal: number;
  sheetInk: number;
  sheetShadow: number;
  /** Registration marks around the landing spot. */
  marks: number;
}

/** Still → canvas hand-off at the very start of the scroll. */
const HANDOFF: readonly [number, number] = [0.004, 0.05];

export interface SceneOptions {
  /**
   * Fly the sheet to the HTML invoice (default). Off in the dark theme: the
   * light still's paper crossing a dark page read as a blank, broken image, so
   * there the instrument fades out inside its plate and the HTML invoice is
   * simply in place when the demo arrives (DESIGN.md's static transfer).
   */
  transfer?: boolean;
}

/** In-plate fade of the whole instrument when the transfer is off. */
const FADE_OUT: readonly [number, number] = [0.6, 0.7];

export function sceneFrame(p: number, { transfer = true }: SceneOptions = {}): SceneFrame {
  const x = clamp01(p);
  if (!transfer) return staticTransferFrame(x);
  const spread = ease(segment(x, PHASE.spread[0], PHASE.spread[1]));
  const s = segment(x, PHASE.scan[0], PHASE.scan[1]);
  const scanVisible = x > PHASE.scan[0] && x < PHASE.scan[1];
  const tilt = ease(s);
  const t = segment(x, PHASE.transfer[0], PHASE.transfer[1]);
  const flight = easeInOut(t);
  const lift = Math.sin(Math.PI * flight) * 0.35;
  const recede = ease(segment(x, PHASE.transfer[0], PHASE.transfer[1] - 0.04));
  const flatten = smoothstep(0.8, 0.9, x);
  const landed = x >= PHASE.land[0];
  // Short hand-off: the blank sheet dwells only briefly before its text appears.
  const sheet3dOpacity = landed ? 1 - smoothstep(0.9, 0.93, x) : 1;
  // While travelling, a perimeter and drop shadow separate the pale sheet from
  // the page; both fade out just before the HTML sheet (with its own shadow)
  // takes over, so nothing doubles at the hand-off.
  const edge = smoothstep(0.64, 0.7, x) * (1 - smoothstep(0.86, 0.9, x));
  const drop = smoothstep(0.64, 0.7, x) * (1 - smoothstep(0.9, 0.95, x));
  // The instrument keeps the photograph's warm backdrop until the bed recedes.
  const backdrop = 1 - smoothstep(0.65, 0.74, x);
  const unclip = smoothstep(0.65, 0.72, x);
  const handoff = smoothstep(HANDOFF[0], HANDOFF[1], x);

  return {
    spread,
    scan: scanVisible ? s : null,
    scanOpacity: scanVisible ? smoothstep(0, 0.06, s) * (1 - smoothstep(0.94, 1, s)) : 0,
    tilt,
    flight,
    lift,
    recede,
    flatten,
    sheet3dOpacity,
    edge,
    drop,
    backdrop,
    unclip,
    stillOpacity: 1 - handoff,
    canvasOpacity: x >= 1 ? 0 : handoff,
    sheetReveal: landed ? 1 : 0,
    sheetInk: smoothstep(0.9, 0.95, x),
    sheetShadow: smoothstep(0.9, 0.95, x),
    // Registration marks only on the final approach, where they point at the
    // destination instead of competing with the flight.
    marks: landed ? 0 : smoothstep(0.78, 0.84, x),
  };
}

function staticTransferFrame(x: number): SceneFrame {
  const full = sceneFrame(x);
  const handoff = smoothstep(HANDOFF[0], HANDOFF[1], x);
  const out = 1 - smoothstep(FADE_OUT[0], FADE_OUT[1], x);
  return {
    ...full,
    // The sheet stays on the bed; nothing flies, nothing lands.
    flight: 0,
    lift: 0,
    recede: 0,
    flatten: 0,
    sheet3dOpacity: 1,
    edge: 0,
    drop: 0,
    // Instrument, plate and backdrop leave together, still clipped to the plate.
    backdrop: out,
    unclip: 0,
    canvasOpacity: x >= 1 ? 0 : handoff * out,
    // The HTML invoice is complete throughout.
    sheetReveal: 1,
    sheetInk: 1,
    sheetShadow: 1,
    marks: 0,
  };
}
