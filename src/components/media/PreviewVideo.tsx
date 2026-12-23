"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";
import { useMotion } from "@/lib/preferences";
import type { VideoEntry } from "@/content/projects";
import { claimPreview, releasePreview } from "./preview-manager";
import styles from "./PreviewVideo.module.css";

interface Props {
  video: VideoEntry;
  /** True while the visitor shows intent (hover/focus on the project). */
  active: boolean;
}

/**
 * A 6–10 s silent loop that plays only on intent, one at a time, never with
 * sound, and never when reduced motion or data saving is on. It sits over the
 * still and can be paused. Loads nothing until first played.
 */
export function PreviewVideo({ video, active }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const motion = useMotion();
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const allowed = motion.known && !motion.reduced && !motion.saveData && !failed && Boolean(video.preview);
  const shouldPlay = allowed && active && !paused;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (shouldPlay) {
      const t = window.setTimeout(() => {
        claimPreview(el);
        el.play().catch(() => {
          /* autoplay refused: stay on the still */
        });
      }, 250);
      return () => window.clearTimeout(t);
    }
    el.pause();
    return undefined;
  }, [shouldPlay]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) el.pause();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      el.pause();
      releasePreview(el);
    };
  }, [allowed]);

  if (!video.preview || !allowed) return null;

  return (
    <div className={styles.wrap} data-playing={playing ? "true" : "false"}>
      <video
        ref={ref}
        className={styles.video}
        muted
        loop
        playsInline
        preload="none"
        poster={video.poster}
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      >
        {video.preview.webm ? <source src={video.preview.webm} type="video/webm" /> : null}
        <source src={video.preview.mp4} type="video/mp4" />
      </video>
      {playing || paused ? (
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play silent preview" : "Pause silent preview"}
        >
          {paused ? <PlayIcon size={14} /> : <PauseIcon size={14} />}
        </button>
      ) : null}
    </div>
  );
}
