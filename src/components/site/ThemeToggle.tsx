"use client";

import { Moon, Sun } from "@/components/icons";
import { setThemeChoice, useTheme } from "@/lib/preferences";
import styles from "./ThemeToggle.module.css";

/**
 * Switch between light and dark. The highlighted half is driven by CSS from
 * <html data-theme> and the system preference, so it is right before
 * hydration; aria-checked follows once React knows the resolved theme.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolved } = useTheme();
  const isDark = resolved === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      className={[styles.toggle, "needs-js", className].filter(Boolean).join(" ")}
      onClick={() => setThemeChoice(isDark ? "light" : "dark")}
      title="Dark theme"
    >
      <span className={styles.opt} data-opt="light">
        <Sun size={15} />
      </span>
      <span className={styles.opt} data-opt="dark">
        <Moon size={15} />
      </span>
      <span className="visually-hidden">Dark theme</span>
    </button>
  );
}
