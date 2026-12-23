"use client";

import Link from "next/link";
import { forwardRef, useState } from "react";
import { ArrowRight, ArrowUpRight, PlayIcon } from "@/components/icons";
import { formatDuration } from "@/content/projects";
import type { Product } from "@/content/products/types";
import { Facts } from "./Facts";
import { Poster, Slate } from "./Screen";
import styles from "./ControlRoom.module.css";

export function formatCaptured(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

interface Props {
  product: Product;
  /** The only published product: shown on its own, without the wall's "On program" label. */
  featured?: boolean;
  /** The visitor started / stopped the full recording (pauses the wall's loops). */
  onPlayingChange: (slug: string, playing: boolean) => void;
}

/**
 * The program (handoff/DESIGN.md v2, "Preview → Take and program"): the
 * selected product's poster in a large 16:10 shell and its confirmed facts.
 * The full tour starts only after "Watch recording"; selecting the same
 * product again does not restart it.
 */
export const Program = forwardRef<HTMLDivElement, Props>(function Program({ product, featured = false, onPlayingChange }, screenRef) {
  const [watching, setWatching] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const tour = product.media?.tour;
  const poster = product.media?.poster;
  const isWatching = watching === product.slug && Boolean(tour);
  const channel = String(product.channel).padStart(2, "0");

  return (
    <section
      className={`${styles.program} ${featured ? styles.featured : ""}`}
      aria-labelledby="program-title"
      data-testid="program"
      data-slug={product.slug}
      data-featured={featured ? "true" : undefined}
    >
      <div className={styles.programMedia}>
        {featured ? null : (
          <p className={`label ${styles.programLabel}`}>
            <span className={styles.dot} aria-hidden="true" /> On program · channel {channel}
          </p>
        )}
        <div className={styles.programShell}>
          <div ref={screenRef} className={styles.programScreen} data-screen="">
            {isWatching && tour ? (
              <video
                key={product.slug}
                ref={(el) => el?.focus({ preventScroll: true })}
                className={styles.fill}
                controls
                autoPlay
                muted
                playsInline
                preload="metadata"
                poster={poster?.webp ?? poster?.src}
                width={tour.width}
                height={tour.height}
                aria-label={`Recording of ${product.name}`}
                onPlay={() => onPlayingChange(product.slug, true)}
                onPause={() => onPlayingChange(product.slug, false)}
                onEnded={() => onPlayingChange(product.slug, false)}
                data-testid="program-video"
              >
                {tour.webm ? <source src={tour.webm} type="video/webm" /> : null}
                <source src={tour.mp4} type="video/mp4" />
              </video>
            ) : poster && failed !== product.slug ? (
              <Poster image={poster} className={styles.fill} alt="" sizes="(min-width: 1024px) 56vw, 90vw" onError={() => setFailed(product.slug)} />
            ) : (
              <Slate product={product} unavailable={!product.anonymous} />
            )}
          </div>
        </div>
        <div className={styles.programPlay}>
          {tour && !isWatching ? (
            <button type="button" className="button button--primary" onClick={() => setWatching(product.slug)} data-action="watch">
              <PlayIcon size={15} /> Watch recording
              <span className={styles.duration}>{formatDuration(tour.durationSec)}</span>
            </button>
          ) : null}
          {product.media && (tour || (poster && failed !== product.slug)) ? (
            <p className={styles.captured}>
              {tour ? "Recorded" : "Captured"} from the live site on {formatCaptured(product.media.capturedOn)}
              {tour ? " · no audio" : ""}
            </p>
          ) : null}
        </div>
        {tour?.transcript.length ? (
          <details className={styles.transcript}>
            <summary className="disclosure-summary">What the recording shows</summary>
            <ol>
              {tour.transcript.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
          </details>
        ) : null}
      </div>

      <div className={styles.facts}>
        <p className="label">{product.category ?? "Product"}</p>
        <h3 id="program-title" className={styles.programTitle}>
          {product.name}
        </h3>
        {product.domain ? <p className={styles.domain}>{product.domain}</p> : null}
        {product.purpose ? <p className={styles.purpose}>{product.purpose}</p> : null}
        <Facts product={product} />
        <div className={styles.programActions}>
          <Link className="button" href={`/work/${product.slug}`}>
            View project <ArrowRight size={15} />
            <span className="visually-hidden">: {product.name}</span>
          </Link>
          {product.liveUrl ? (
            <a className="button" href={product.liveUrl} target="_blank" rel="noopener noreferrer" data-action="visit">
              Visit live site <ArrowUpRight size={15} />
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
});
