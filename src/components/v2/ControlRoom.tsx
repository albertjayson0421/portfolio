"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, PauseIcon, PlayIcon } from "@/components/icons";
import {
  countLabel,
  filterProducts,
  matchLabel,
  nextSelection,
  readFilter,
  sanitizeFilter,
  shortStack,
  techCounts,
  techSummary,
  wallControls,
  writeFilter,
  type WallFilter,
} from "@/content/products/logic";
import type { Product } from "@/content/products/types";
import { useMediaQuery, useMotion } from "@/lib/preferences";
import { Monitor } from "./Monitor";
import { Program } from "./Program";
import { PreviewDirector } from "./preview-director";
import { takeTransition } from "./take";
import styles from "./ControlRoom.module.css";

/* Filters live in the query string (?category=…&tech=…) so links and Back keep them. */
const URL_EVENT = "controlroom:url";
function subscribeUrl(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(URL_EVENT, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(URL_EVENT, cb);
  };
}
const clientSearch = () => window.location.search;
const serverSearch = () => "";

/** The filtered count is worded "N matching products" so it never reads as a portfolio total. */
const resultLabel = (n: number, f: WallFilter) => (f.channel || f.tech ? matchLabel(n) : countLabel(n));

export function ControlRoom({ products }: { products: Product[] }) {
  const search = useSyncExternalStore(subscribeUrl, clientSearch, serverSearch);
  const filter = useMemo(() => sanitizeFilter(products, readFilter(search)), [products, search]);
  const controls = useMemo(() => wallControls(products), [products]);
  const matches = useMemo(() => filterProducts(products, filter), [products, filter]);
  // Option counts follow the active category, so they agree with the result count.
  const optionCounts = useMemo(() => techCounts(products, filter.channel), [products, filter.channel]);
  /* One product: no wall tile repeating the program and nothing to filter;
     the program itself is the featured product (REVIEW.md v2, P2). */
  const single = products.length === 1;

  const [chosen, setChosen] = useState<string | null>(products[0]?.slug ?? null);
  const selectedSlug = nextSelection(matches, chosen);
  const selected = matches.find((p) => p.slug === selectedSlug) ?? null;

  const [announcement, setAnnouncement] = useState("");
  const [userPaused, setUserPaused] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const programScreen = useRef<HTMLDivElement>(null);
  const techId = useId();

  const motion = useMotion();
  const wide = useMediaQuery("(min-width: 1024px)", false);
  const autoplay = motion.known && !motion.reduced && !motion.saveData;
  const hasLoops = !single && products.some((p) => p.media?.loop);

  /* One director per wall; created lazily by the first monitor that needs it. */
  const directorRef = useRef<PreviewDirector | null>(null);
  const director = useCallback(() => (directorRef.current ??= new PreviewDirector(4)), []);
  useEffect(
    () => () => {
      directorRef.current?.dispose();
      directorRef.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!hasLoops) return;
    const d = director();
    d.setMax(wide ? 4 : 1);
    d.setAllowed(autoplay && !userPaused && !(playing !== null && playing === selectedSlug));
  }, [director, hasLoops, wide, autoplay, userPaused, playing, selectedSlug]);

  const setFilter = (next: WallFilter) => {
    const clean = sanitizeFilter(products, next);
    const qs = writeFilter(window.location.search, clean);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs}${window.location.hash}`);
    window.dispatchEvent(new Event(URL_EVENT));
    const nextMatches = filterProducts(products, clean);
    setChosen(nextSelection(nextMatches, selectedSlug));
    setAnnouncement(nextMatches.length ? resultLabel(nextMatches.length, clean) : "No matching products");
  };
  const clear = () => setFilter({ channel: null, tech: null });

  const select = (p: Product, screen: HTMLElement | null, pointer: boolean) => {
    if (p.slug === selectedSlug) return; // pressing the selection again never restarts the program
    if (pointer && wide && !motion.reduced && screen && programScreen.current) {
      takeTransition(screen, programScreen.current, p.media?.poster?.webp ?? p.media?.poster?.src ?? null);
    }
    setChosen(p.slug);
    setAnnouncement(`Selected ${p.name}`);
  };

  const filtered = Boolean(filter.channel || filter.tech);
  const hidden = products.length - matches.length;
  const summary = filter.tech ? techSummary(products, filter.tech) : null;

  return (
    <div className={styles.room} data-testid="control-room" data-single={single ? "true" : undefined}>
      {single ? null : (
      <div className={styles.controls}>
        {controls.showChannels ? (
          <div role="group" aria-label="Category" className={styles.chips}>
            <button type="button" className={styles.chip} aria-pressed={!filter.channel} onClick={() => setFilter({ ...filter, channel: null })}>
              All
            </button>
            {controls.channels.map((c) => (
              <button
                key={c.id}
                type="button"
                className={styles.chip}
                aria-pressed={filter.channel === c.id}
                onClick={() => setFilter({ ...filter, channel: filter.channel === c.id ? null : c.id })}
              >
                {c.label}
              </button>
            ))}
          </div>
        ) : null}
        <div className={styles.tools}>
          {controls.showStackFinder ? (
            <div className={styles.finder}>
              <label htmlFor={techId} className={styles.finderLabel}>
                Find a technology
              </label>
              <select id={techId} className={styles.select} value={filter.tech ?? ""} onChange={(e) => setFilter({ ...filter, tech: e.target.value || null })}>
                <option value="">All technologies</option>
                {controls.technologies.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({optionCounts.get(t.id) ?? 0})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <p className={styles.count} data-testid="wall-count">
            {resultLabel(matches.length, filter)}
            {filtered && hidden ? <span className={styles.hidden}> · {hidden} hidden</span> : null}
          </p>
          {filtered ? (
            <button type="button" className={`button button--small ${styles.clear}`} onClick={clear}>
              Clear filters
            </button>
          ) : null}
          {autoplay && matches.some((p) => p.media?.loop) ? (
            <button type="button" className={`button button--small ${styles.pause}`} aria-pressed={userPaused} onClick={() => setUserPaused((v) => !v)}>
              {userPaused ? <PlayIcon size={14} /> : <PauseIcon size={14} />}
              {userPaused ? "Play previews" : "Pause previews"}
            </button>
          ) : null}
        </div>
      </div>
      )}
      {summary ? (
        <p className={styles.summary} data-testid="tech-summary">
          {summary}
        </p>
      ) : null}
      <p className="visually-hidden" role="status" aria-live="polite" data-testid="wall-status">
        {announcement}
      </p>

      {matches.length ? (
        <>
          {single ? null : (
            /* data-count sizes the columns from the published total (not the
               filtered matches), so filtering never resizes the tiles. */
            <ul className={styles.wall} aria-label="Products on the wall" data-count={products.length}>
              {matches.map((p) => (
                <Monitor key={p.slug} product={p} selected={p.slug === selectedSlug} onSelect={select} director={director} />
              ))}
            </ul>
          )}
          <ol className={styles.guide} aria-label="Products">
            {matches.map((p) => (
              <li key={p.slug}>
                <Link href={`/work/${p.slug}`} className={styles.row}>
                  <span className={styles.rowNum} aria-hidden="true">
                    {String(p.channel).padStart(2, "0")}
                  </span>
                  <span className={styles.rowText}>
                    <strong className={styles.rowName}>{p.name}</strong>
                    {p.category || p.technologies.length ? (
                      <span className={styles.rowMeta}>{[p.category, shortStack(p, 3).join(", ")].filter(Boolean).join(" · ")}</span>
                    ) : null}
                  </span>
                  <ArrowRight size={18} className={styles.rowArrow} />
                </Link>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className={styles.none} data-testid="no-matches">
          <p className={styles.noneTitle}>No matching products</p>
          <button type="button" className="button" onClick={clear}>
            Show all products
          </button>
        </div>
      )}

      {selected ? (
        <Program
          ref={programScreen}
          product={selected}
          featured={single}
          onPlayingChange={(slug, on) => setPlaying(on ? slug : (cur) => (cur === slug ? null : cur))}
        />
      ) : null}
    </div>
  );
}
