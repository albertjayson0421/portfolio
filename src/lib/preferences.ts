"use client";

/**
 * Visitor preferences that live in the browser: theme and motion.
 *
 * The inline script in app/layout.tsx applies stored choices to <html> before
 * first paint. These helpers read and change them afterwards, and expose them
 * to React through useSyncExternalStore (no setState-in-effect, no flash).
 */
import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
export type ThemeChoice = Theme | "system";

const THEME_KEY = "theme";
const MOTION_KEY = "motion";

const listeners = new Set<() => void>();
function emit() {
  for (const l of listeners) l();
}

function safeSet(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: the choice still applies for this page view */
  }
}

export function readThemeChoice(): ThemeChoice {
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") return attr;
  return "system";
}

export function resolveTheme(choice: ThemeChoice = readThemeChoice()): Theme {
  if (choice !== "system") return choice;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function setThemeChoice(choice: ThemeChoice) {
  const root = document.documentElement;
  if (choice === "system") {
    root.removeAttribute("data-theme");
    safeSet(THEME_KEY, null);
  } else {
    root.setAttribute("data-theme", choice);
    safeSet(THEME_KEY, choice);
  }
  emit();
}

/** True when the visitor (or their system) asked for reduced motion. */
export function readMotionReduced(): boolean {
  if (document.documentElement.getAttribute("data-motion") === "reduce") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function readSiteMotionChoice(): "full" | "reduce" {
  return document.documentElement.getAttribute("data-motion") === "reduce" ? "reduce" : "full";
}

export function setSiteMotion(choice: "full" | "reduce") {
  const root = document.documentElement;
  if (choice === "reduce") {
    root.setAttribute("data-motion", "reduce");
    safeSet(MOTION_KEY, "reduce");
  } else {
    root.removeAttribute("data-motion");
    safeSet(MOTION_KEY, null);
  }
  emit();
}

export function readSaveData(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return Boolean(nav.connection?.saveData);
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const queries = [
    window.matchMedia("(prefers-color-scheme: dark)"),
    window.matchMedia("(prefers-reduced-motion: reduce)"),
  ];
  for (const q of queries) q.addEventListener("change", callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_KEY) {
      const v = e.newValue;
      if (v === "light" || v === "dark") document.documentElement.setAttribute("data-theme", v);
      else document.documentElement.removeAttribute("data-theme");
    }
    if (e.key === MOTION_KEY) {
      if (e.newValue === "reduce") document.documentElement.setAttribute("data-motion", "reduce");
      else document.documentElement.removeAttribute("data-motion");
    }
    callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    for (const q of queries) q.removeEventListener("change", callback);
    window.removeEventListener("storage", onStorage);
  };
}

export interface ThemeState {
  choice: ThemeChoice;
  resolved: Theme;
  /** False during server render and hydration. */
  known: boolean;
}

const SERVER_THEME = "system|light|0";

export function useTheme(): ThemeState {
  const snap = useSyncExternalStore(
    subscribe,
    () => {
      const choice = readThemeChoice();
      return `${choice}|${resolveTheme(choice)}|1`;
    },
    () => SERVER_THEME,
  );
  const [choice, resolved, known] = snap.split("|");
  return { choice: choice as ThemeChoice, resolved: resolved as Theme, known: known === "1" };
}

export interface MotionState {
  reduced: boolean;
  siteChoice: "full" | "reduce";
  systemReduced: boolean;
  saveData: boolean;
  known: boolean;
}

export function useMotion(): MotionState {
  const snap = useSyncExternalStore(
    subscribe,
    () =>
      [
        readMotionReduced() ? 1 : 0,
        readSiteMotionChoice(),
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0,
        readSaveData() ? 1 : 0,
        1,
      ].join("|"),
    () => "1|full|0|0|0",
  );
  const [reduced, siteChoice, systemReduced, saveData, known] = snap.split("|");
  return {
    reduced: reduced === "1",
    siteChoice: siteChoice as "full" | "reduce",
    systemReduced: systemReduced === "1",
    saveData: saveData === "1",
    known: known === "1",
  };
}

/** Subscribes to a media query; returns `serverValue` until hydrated. */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
