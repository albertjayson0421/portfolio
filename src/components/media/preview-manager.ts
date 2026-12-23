"use client";

/**
 * Guarantees that at most one silent preview plays at a time, and that
 * previews pause when the page is hidden.
 */
let current: HTMLVideoElement | null = null;

export function claimPreview(video: HTMLVideoElement) {
  if (current && current !== video) current.pause();
  current = video;
}

export function releasePreview(video: HTMLVideoElement) {
  if (current === video) current = null;
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && current) current.pause();
  });
}
