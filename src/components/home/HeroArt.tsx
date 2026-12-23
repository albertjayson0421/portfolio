import { ART, srcSet } from "@/content/art";
import styles from "./Hero.module.css";

/**
 * The art-directed still. Desktop uses the full composition (instrument on the
 * right, quiet left); phones get a computed close crop. It is decorative next
 * to the hero copy (empty alt), the LCP image, and the permanent fallback for
 * the procedural scene.
 */
export function HeroArt() {
  const hero = ART.hero;
  const crop = ART.heroCrop;
  return (
    <div className={styles.art} data-scene-art="">
      <picture>
        <source media="(max-width: 1023px)" type="image/avif" srcSet={srcSet(crop, "avif")} sizes="(max-width: 767px) 100vw, 640px" />
        <source media="(max-width: 1023px)" type="image/webp" srcSet={srcSet(crop, "webp")} sizes="(max-width: 767px) 100vw, 640px" />
        <source media="(max-width: 1023px)" srcSet={srcSet(crop, "jpg")} sizes="(max-width: 767px) 100vw, 640px" />
        <source type="image/avif" srcSet={srcSet(hero, "avif")} sizes="(min-width: 1440px) 60vw, 64vw" />
        <source type="image/webp" srcSet={srcSet(hero, "webp")} sizes="(min-width: 1440px) 60vw, 64vw" />
        <img
          className={styles.artImg}
          src={`/art/${hero.name}-1440.jpg`}
          srcSet={srcSet(hero, "jpg")}
          sizes="(min-width: 1440px) 60vw, 64vw"
          width={hero.width}
          height={hero.height}
          alt=""
          fetchPriority="high"
          decoding="async"
          data-scene-img=""
        />
      </picture>
    </div>
  );
}
