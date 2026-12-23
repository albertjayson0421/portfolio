import { ArrowDown, ArrowDownRight } from "@/components/icons";
import { DemoJumpLink } from "@/components/home/DemoJumpLink";
import { HeroArt } from "@/components/home/HeroArt";
import styles from "@/components/home/Hero.module.css";

/**
 * Opening of the Lab: the v1 instrument still, which the procedural scene
 * takes over on the first scroll (data-scene-start / data-scene-art).
 */
export function LabHero() {
  return (
    <section id="intro" className={styles.hero} aria-labelledby="lab-hero-title" data-scene-start="">
      <div className={`container grid ${styles.grid}`}>
        <div className={styles.copy}>
          <p className="label">The Lab · interactive reconstructions · sample data</p>
          <h1 id="lab-hero-title" className={styles.name}>
            <span>The</span> <span>Lab</span>
          </h1>
          <p className={styles.role}>Three systems from my résumé, rebuilt so you can operate them.</p>
          <p className={styles.statement}>
            Scroll, and the instrument reads, checks and routes a sample invoice — then it is yours to break. Everything runs in your
            browser; nothing is uploaded or sent.
          </p>
          <div className={styles.actions}>
            <DemoJumpLink className="button button--primary">
              Try the invoice demo
              <ArrowDownRight size={15} />
            </DemoJumpLink>
            <a className="button" href="#search">
              Search and inventory
              <ArrowDown size={15} />
            </a>
          </div>
        </div>
      </div>
      <HeroArt />
    </section>
  );
}
