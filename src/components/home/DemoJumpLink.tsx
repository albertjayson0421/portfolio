"use client";

import type { ReactNode } from "react";

/**
 * "Try the invoice demo". A real anchor (#demo) that works without JS; with JS
 * it jumps instantly (no smooth scroll through the scene) and moves focus to
 * the demo heading, so keyboard users land in the usable state.
 */
export function DemoJumpLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a
      href="#demo"
      className={className}
      onClick={(e) => {
        const target = document.getElementById("demo-title");
        if (!target) return;
        e.preventDefault();
        history.pushState(null, "", "#demo");
        document.getElementById("demo")?.scrollIntoView({ behavior: "instant", block: "start" });
        target.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
}
