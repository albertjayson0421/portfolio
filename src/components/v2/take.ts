"use client";

/**
 * "Take" (handoff/DESIGN.md v2, "Preview → Take and program"): on pointer
 * selection on a wide screen, a decorative copy of the monitor flies into the
 * stationary program screen for 280 ms and is removed. The real program has
 * already updated underneath; nothing interactive moves, nothing scrolls.
 * Skipped (instant switch) when either end is off screen, or when another take
 * is still running (fast repeated input).
 */
let running: Animation | null = null;

function onScreen(r: DOMRect) {
  if (r.width === 0 || r.height === 0) return false;
  const visibleH = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
  return visibleH >= r.height * 0.6 && r.left >= 0 && r.right <= window.innerWidth + 1;
}

export function takeTransition(from: Element, to: Element, image: string | null): boolean {
  if (running) {
    running.cancel();
    return false;
  }
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!onScreen(a) || !onScreen(b) || typeof Element.prototype.animate !== "function") return false;

  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("data-take-ghost", "");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    zIndex: "60",
    pointerEvents: "none",
    transformOrigin: "0 0",
    background: "var(--monitor-screen)",
    border: "1px solid var(--monitor-border)",
    backgroundImage: image ? `url("${image}")` : "none",
    backgroundSize: "contain",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(ghost);

  const anim = ghost.animate(
    [
      { transform: "translate(0, 0) scale(1, 1)", opacity: 1 },
      { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width}, ${b.height / a.height})`, opacity: 0.85 },
    ],
    { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
  running = anim;
  const done = () => {
    ghost.remove();
    if (running === anim) running = null;
  };
  anim.onfinish = done;
  anim.oncancel = done;
  return true;
}
