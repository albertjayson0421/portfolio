"use client";

/**
 * Plays the wall's muted loops within the limits in handoff/DESIGN.md v2
 * ("Motion, performance, and accessibility"):
 *  - posters first; loops only on visible monitors, after first paint;
 *  - at most `max` decoding at once (4 on wide desktop, 1 otherwise);
 *  - hovered / focused / selected monitors first, then DOM order;
 *  - staggered starts (80 ms) — never on with reduced motion or Save-Data;
 *  - paused while the tab is hidden, while the program recording plays, or
 *    after "Pause previews"; sources released when a monitor leaves the view.
 */
export type PreviewState = "poster" | "loading" | "playing" | "error";

interface Entry {
  id: string;
  order: number;
  video: HTMLVideoElement;
  target: Element;
  sources: { mp4: string; webm?: string };
  visible: boolean;
  boost: number;
  state: PreviewState;
  timer: number | null;
  notify: (s: PreviewState) => void;
}

export const STAGGER_MS = 80;

export class PreviewDirector {
  private entries = new Map<string, Entry>();
  private io: IntersectionObserver | null = null;
  private allowed = false;
  private max: number;
  private onVisibility = () => this.reconcile();

  constructor(max: number) {
    this.max = max;
    if (typeof window !== "undefined") {
      this.io = new IntersectionObserver(
        (records) => {
          for (const r of records) {
            const e = this.find(r.target);
            if (e) e.visible = r.isIntersecting && r.intersectionRatio > 0.25;
          }
          this.reconcile();
        },
        { threshold: [0, 0.25, 0.6] },
      );
      document.addEventListener("visibilitychange", this.onVisibility);
    }
  }

  dispose() {
    for (const e of this.entries.values()) this.stop(e, true);
    this.entries.clear();
    this.io?.disconnect();
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.onVisibility);
  }

  setMax(max: number) {
    if (max !== this.max) {
      this.max = max;
      this.reconcile();
    }
  }

  /** Motion allowed, not paused by the visitor, no program playing. */
  setAllowed(allowed: boolean) {
    if (allowed !== this.allowed) {
      this.allowed = allowed;
      this.reconcile();
    }
  }

  register(id: string, order: number, video: HTMLVideoElement, target: Element, sources: Entry["sources"], notify: Entry["notify"]) {
    this.unregister(id);
    const e: Entry = { id, order, video, target, sources, visible: false, boost: 0, state: "poster", timer: null, notify };
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = "none";
    // A late "playing" after a pause, or an "error" from releasing the source,
    // must not change the state.
    video.addEventListener("playing", () => {
      if (!video.paused) this.set(e, "playing");
    });
    video.addEventListener("error", () => {
      if (video.getAttribute("src")) this.set(e, "error");
    });
    this.entries.set(id, e);
    this.io?.observe(target);
  }

  unregister(id: string) {
    const e = this.entries.get(id);
    if (!e) return;
    this.stop(e, true);
    this.io?.unobserve(e.target);
    this.entries.delete(id);
  }

  /** 2 = hovered or focused, 1 = selected, 0 = neither. */
  setBoost(id: string, boost: number) {
    const e = this.entries.get(id);
    if (e && e.boost !== boost) {
      e.boost = boost;
      this.reconcile();
    }
  }

  /** Ids currently decoding (tests and debugging). */
  active(): string[] {
    return [...this.entries.values()].filter((e) => e.state === "loading" || e.state === "playing").map((e) => e.id);
  }

  private find(target: Element) {
    for (const e of this.entries.values()) if (e.target === target) return e;
    return undefined;
  }

  private set(e: Entry, s: PreviewState) {
    if (e.state === s) return;
    e.state = s;
    e.notify(s);
  }

  private reconcile() {
    const ok = this.allowed && !(typeof document !== "undefined" && document.hidden);
    const chosen = ok
      ? [...this.entries.values()]
          .filter((e) => e.visible && e.state !== "error")
          .sort((a, b) => b.boost - a.boost || a.order - b.order)
          .slice(0, this.max)
      : [];
    const keep = new Set(chosen.map((e) => e.id));
    for (const e of this.entries.values()) {
      if (!keep.has(e.id)) this.stop(e, !e.visible || !ok);
    }
    let delay = 0;
    for (const e of chosen) {
      if (e.state === "poster" && e.timer === null) {
        e.timer = window.setTimeout(() => {
          e.timer = null;
          this.start(e);
        }, delay);
        delay += STAGGER_MS;
      }
    }
  }

  private start(e: Entry) {
    if (e.state === "error") return;
    if (!e.video.getAttribute("src")) {
      e.video.src = e.sources.webm && e.video.canPlayType("video/webm") ? e.sources.webm : e.sources.mp4;
    }
    this.set(e, "loading");
    e.video.play().catch(() => {
      /* interrupted by a pause or unload; the next reconcile decides again */
    });
  }

  private stop(e: Entry, release: boolean) {
    if (e.timer !== null) {
      clearTimeout(e.timer);
      e.timer = null;
    }
    if (e.state === "error") return;
    if (!e.video.paused) e.video.pause();
    if (release && e.video.getAttribute("src")) {
      e.video.removeAttribute("src");
      e.video.load();
    }
    this.set(e, "poster");
  }
}
