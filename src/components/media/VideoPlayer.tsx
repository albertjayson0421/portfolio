"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown } from "@/components/icons";
import { formatDuration, type VideoEntry } from "@/content/projects";
import styles from "./VideoPlayer.module.css";

interface Props {
  video: VideoEntry;
  /** Where to send people if the file cannot play. */
  fallbackHref: string | null;
  fallbackLabel: string;
}

/**
 * User-initiated player: native controls, inline playback, fullscreen,
 * chapters, text descriptions and a transcript. Never autoplays and has no
 * audio track. If the media fails, it says so and offers the interactive
 * version instead of pretending to play.
 */
export function VideoPlayer({ video, fallbackHref, fallbackLabel }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const lastSource = useRef<HTMLSourceElement>(null);
  const [failed, setFailed] = useState(false);
  // Chapter on screen, once playback has started: the text-led steps follow it.
  const [current, setCurrent] = useState<number | null>(null);
  const uid = useId();
  const label = video.kind === "reconstruction" ? "Reconstruction · Sample data" : "Recording";

  useEffect(() => {
    const el = ref.current;
    const src = lastSource.current;
    if (!el || !src) return;
    // A <source> that fails fires "error" on the source element, not the video.
    const onError = () => setFailed(true);
    src.addEventListener("error", onError);
    el.addEventListener("error", onError);
    return () => {
      src.removeEventListener("error", onError);
      el.removeEventListener("error", onError);
    };
  }, []);

  const follow = () => {
    const el = ref.current;
    if (!el || (el.paused && el.currentTime === 0)) return;
    let index = 0;
    video.chapters.forEach((c, i) => {
      if (c.start <= el.currentTime + 0.05) index = i;
    });
    setCurrent((prev) => (prev === index ? prev : index));
  };

  const seek = (t: number) => {
    const el = ref.current;
    if (!el) return;
    el.currentTime = t;
    el.play().catch(() => {
      /* user can press play */
    });
    el.focus();
  };

  return (
    <figure className={styles.player} data-video-kind={video.kind} data-testid="video-player">
      {/* Label and title live in HTML outside the image (DESIGN.md: media). */}
      <div className={styles.bar}>
        <span className={styles.kind}>{label}</span>
        <span className={styles.barTitle}>{video.title}</span>
      </div>
      <div className={styles.frame}>
        {failed ? (
          <div className={styles.fallback} role="alert" data-testid="video-fallback">
            <p className={styles.fallbackTitle}>This video could not be loaded.</p>
            <p>
              The recording shows the same steps as the interactive version, which works without it.
            </p>
            {fallbackHref ? (
              <Link className="button button--primary" href={fallbackHref}>
                {fallbackLabel}
              </Link>
            ) : null}
          </div>
        ) : (
          <video
            ref={ref}
            className={styles.video}
            controls
            playsInline
            preload="none"
            poster={video.poster}
            width={video.width}
            height={video.height}
            aria-describedby={`${uid}-caption`}
            controlsList="nodownload"
            onTimeUpdate={follow}
            onSeeked={follow}
          >
            {video.full.webm ? <source src={video.full.webm} type="video/webm" /> : null}
            <source ref={lastSource} src={video.full.mp4} type="video/mp4" />
            {video.chaptersVtt ? <track kind="chapters" src={video.chaptersVtt} srcLang="en" label="Chapters" /> : null}
            {video.descriptions ? (
              <track kind="descriptions" src={video.descriptions} srcLang="en" label="Step descriptions" />
            ) : null}
            {video.captions ? <track kind="captions" src={video.captions} srcLang="en" label="English" /> : null}
          </video>
        )}
      </div>
      <figcaption id={`${uid}-caption`} className={styles.caption}>
        <span className="visually-hidden">{video.title}. </span>
        <span className={styles.meta}>
          {formatDuration(video.durationSec)} · no audio · {video.note}
        </span>
      </figcaption>

      {fallbackHref && !failed ? (
        <Link className={`button button--primary ${styles.tryNow}`} href={fallbackHref} data-action="try-demo">
          {fallbackLabel}
          <ArrowDown size={15} />
        </Link>
      ) : null}

      {/* A text-led walkthrough of the same steps, legible at phone size; each
          timestamp seeks the video. */}
      {video.chapters.length > 1 && !failed ? (
        <div className={styles.chapters}>
          <p className="label" id={`${uid}-chapters`}>
            What happens
          </p>
          <ol aria-labelledby={`${uid}-chapters`} className={styles.steps}>
            {video.chapters.map((c, i) => (
              <li key={c.start} className={styles.step} data-current={current === i ? "true" : undefined}>
                <button
                  type="button"
                  onClick={() => seek(c.start)}
                  className={styles.chapter}
                  aria-current={current === i ? "step" : undefined}
                >
                  <span className={styles.stepNo}>{String(i + 1).padStart(2, "0")}</span>
                  <span className={styles.stepTitle}>
                    {c.title}
                    {current === i ? (
                      <span className={styles.nowTag} aria-hidden="true">
                        Now
                      </span>
                    ) : null}
                  </span>
                  <span className={`${styles.stepTime} tnum`}>
                    <span className="visually-hidden">play from </span>
                    {formatDuration(c.start)}
                  </span>
                </button>
                {c.summary ? <p className={styles.stepText}>{c.summary}</p> : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {video.transcript.length ? (
        <details className={styles.transcript}>
          <summary className="disclosure-summary">Descriptive transcript</summary>
          <div className={styles.transcriptBody}>
            {video.transcript.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </details>
      ) : null}
    </figure>
  );
}
