"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { shortStack } from "@/content/products/logic";
import type { Product } from "@/content/products/types";
import type { PreviewDirector, PreviewState } from "./preview-director";
import { Poster, Slate } from "./Screen";
import styles from "./ControlRoom.module.css";

interface Props {
  product: Product;
  selected: boolean;
  onSelect: (p: Product, screen: HTMLElement | null, pointer: boolean) => void;
  director: () => PreviewDirector;
}

/**
 * One monitor (handoff/DESIGN.md v2, "Monitors, channels and states"). The
 * screen is a real button ("Select …"); the name below is a separate link to
 * the product page, so nothing interactive is nested and the wall works
 * without JavaScript.
 */
export function Monitor({ product, selected, onSelect, director }: Props) {
  const [media, setMedia] = useState<PreviewState>("poster");
  const [posterFailed, setPosterFailed] = useState(false);
  const cell = useRef<HTMLLIElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const screen = useRef<HTMLSpanElement>(null);
  const describedBy = useId();
  const loop = product.media?.loop;
  const poster = product.media?.poster;
  const techs = shortStack(product, 2);
  const channel = String(product.channel).padStart(2, "0");

  useEffect(() => {
    if (!loop || !video.current || !cell.current) return;
    const d = director();
    d.register(product.slug, product.channel, video.current, cell.current, { mp4: loop.mp4, webm: loop.webm }, setMedia);
    return () => d.unregister(product.slug);
  }, [director, loop, product.slug, product.channel]);

  useEffect(() => {
    if (loop) director().setBoost(product.slug, selected ? 1 : 0);
  }, [director, loop, product.slug, selected]);

  const boost = (on: boolean) => {
    if (loop) director().setBoost(product.slug, on ? 2 : selected ? 1 : 0);
  };

  const unavailable = posterFailed || media === "error" || (!poster && !product.anonymous);
  const state = posterFailed ? "error" : media;

  return (
    <li ref={cell} className={styles.cell} data-selected={selected ? "true" : undefined} data-media={state} data-slug={product.slug}>
      <div className={styles.monitor}>
        <button
          type="button"
          className={styles.pick}
          aria-pressed={selected}
          aria-label={`Select ${product.name}`}
          aria-describedby={describedBy}
          onClick={(e) => onSelect(product, screen.current, e.detail > 0)}
          onPointerEnter={() => boost(true)}
          onPointerLeave={() => boost(false)}
          onFocus={() => boost(true)}
          onBlur={() => boost(false)}
        >
          <span ref={screen} className={styles.screen} data-screen="">
            {poster && !posterFailed ? (
              <Poster
                image={poster}
                className={styles.fill}
                eager={product.channel <= 5}
                sizes="(min-width: 1600px) 300px, (min-width: 1024px) 20vw, 33vw"
                onError={() => setPosterFailed(true)}
              />
            ) : (
              <Slate product={product} unavailable={unavailable} />
            )}
            {loop ? <video ref={video} className={`${styles.fill} ${styles.loop}`} muted playsInline loop preload="none" aria-hidden="true" tabIndex={-1} /> : null}
            {poster && !posterFailed ? (
              <span className={styles.tag} aria-hidden="true">
                {media === "error" ? "Preview unavailable" : "Preview"}
              </span>
            ) : null}
            <span className={styles.lower} id={describedBy}>
              {product.purpose ? <span className={styles.lowerText}>{product.purpose}</span> : null}
              {techs.length ? <span className={styles.lowerTech}>{techs.join(" · ")}</span> : null}
              {!product.purpose && !techs.length ? <span className={styles.lowerText}>{product.category ?? product.name}</span> : null}
            </span>
          </span>
        </button>
        <div className={styles.footer}>
          <span className={styles.num} aria-hidden="true">
            {channel}
          </span>
          <Link href={`/work/${product.slug}`} className={styles.name}>
            {product.name}
            <span className="visually-hidden">, project details</span>
          </Link>
          {selected ? (
            <span className={styles.tally}>
              <span className={styles.dot} aria-hidden="true" />
              On program
            </span>
          ) : null}
        </div>
      </div>
    </li>
  );
}
