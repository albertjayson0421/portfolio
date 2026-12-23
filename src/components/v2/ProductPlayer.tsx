"use client";

import { useState } from "react";
import { PlayIcon } from "@/components/icons";
import { formatDuration } from "@/content/projects";
import type { ImageAsset, Product, TourAsset } from "@/content/products/types";
import { Poster, Slate } from "./Screen";
import { formatCaptured } from "./Program";
import styles from "./ProductPage.module.css";

/**
 * Product-page player (handoff/DESIGN.md v2, "Mobile guide and product
 * detail"). Desktop: the tour in a 16:10 shell. Phones: the portrait
 * recording in a centred 9:19.5 viewport (≤70svh, never cropped) when one
 * exists, otherwise the desktop recording with visible text steps. Nothing
 * plays until the visitor asks; no sound.
 */
export function ProductPlayer({ product }: { product: Product }) {
  const m = product.media;
  const desktop = m?.tour;
  const phone = m?.mobileTour ?? m?.tour;
  const portrait = Boolean(m?.mobileTour);
  const steps = (portrait ? m?.mobileTour?.transcript : desktop?.transcript) ?? desktop?.transcript ?? [];

  return (
    <div className={styles.player} data-testid="product-player">
      <div className={styles.desktopOnly}>
        <Clip
          variant="wide"
          product={product}
          tour={desktop}
          poster={m?.poster}
          label="Watch recording"
        />
      </div>
      <div className={styles.phoneOnly}>
        <Clip
          variant={portrait ? "portrait" : "wide"}
          product={product}
          tour={phone}
          poster={portrait ? (m?.mobilePoster ?? m?.poster) : m?.poster}
          label={portrait ? "Play phone recording" : "Watch recording"}
        />
      </div>
      {m && (desktop || phone) ? (
        <p className={styles.captured}>
          Recorded from the live site on {formatCaptured(m.capturedOn)} · no audio
        </p>
      ) : null}
      {steps.length ? (
        <div className={styles.steps}>
          <p className="label">What the recording shows</p>
          <ol>
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}

function Clip({
  variant,
  product,
  tour,
  poster,
  label,
}: {
  variant: "wide" | "portrait";
  product: Product;
  tour: TourAsset | undefined;
  poster: ImageAsset | undefined;
  label: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className={styles.clip} data-variant={variant}>
      <div className={styles.shell}>
        <div className={styles.screen} data-variant={variant}>
          {playing && tour ? (
            <video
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
              data-testid={`player-${variant}`}
            >
              {tour.webm ? <source src={tour.webm} type="video/webm" /> : null}
              <source src={tour.mp4} type="video/mp4" />
            </video>
          ) : poster && !failed ? (
            <Poster image={poster} className={styles.fill} alt="" eager onError={() => setFailed(true)} />
          ) : (
            <Slate product={product} unavailable={!product.anonymous} />
          )}
        </div>
      </div>
      {tour && !playing ? (
        <button type="button" className={`button button--primary ${styles.play}`} onClick={() => setPlaying(true)} data-action="watch">
          <PlayIcon size={15} /> {label}
          <span className={styles.duration}>{formatDuration(tour.durationSec)}</span>
        </button>
      ) : null}
    </div>
  );
}
