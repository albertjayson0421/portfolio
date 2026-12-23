"use client";

import { setSiteMotion, setThemeChoice, useMotion, useTheme, type ThemeChoice } from "@/lib/preferences";
import styles from "./PreferenceControls.module.css";

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Theme (including "follow the system") and site-wide motion preference. */
export function PreferenceControls() {
  const theme = useTheme();
  const motion = useMotion();

  return (
    <div className={`${styles.prefs} needs-js`}>
      <fieldset className={styles.group}>
        <legend className="label">Theme</legend>
        <div className={styles.options}>
          {THEMES.map((t) => (
            <label key={t.value} className={styles.option}>
              <input
                type="radio"
                name="theme-choice"
                value={t.value}
                checked={theme.known ? theme.choice === t.value : t.value === "system"}
                onChange={() => setThemeChoice(t.value)}
              />
              <span>{t.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.group}>
        <p className="label" id="motion-label">
          Motion
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={motion.siteChoice === "reduce"}
          className={styles.switch}
          onClick={() => setSiteMotion(motion.siteChoice === "reduce" ? "full" : "reduce")}
          data-motion-toggle=""
        >
          <span className={styles.knob} aria-hidden="true" />
          <span>Reduce motion</span>
        </button>
        {motion.known && motion.systemReduced ? (
          <p className={styles.hint}>Your system already asks for reduced motion; the site follows it.</p>
        ) : null}
      </div>
    </div>
  );
}
