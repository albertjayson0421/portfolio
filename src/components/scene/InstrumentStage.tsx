"use client";

import { Canvas, advance } from "@react-three/fiber";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Component, useEffect, useRef, type ReactNode } from "react";
import { NeutralToneMapping, PCFShadowMap } from "three";
import { sceneFrame } from "./choreography";
import { Instrument, type StageState } from "./Instrument";
import styles from "./InstrumentStage.module.css";

gsap.registerPlugin(ScrollTrigger);

type FailReason = "context-lost" | "error" | "transfer";

interface Props {
  theme: "light" | "dark";
  onFail: (reason: FailReason) => void;
}

/** Scroll velocity (px/s) above which the landing skips straight to HTML. */
const GUARD_VELOCITY = 2400;

/**
 * The pinned layer that carries the instrument from the opening frame to the
 * demo. Native scrolling only: ScrollTrigger reads the scroll position, it
 * never pins, snaps or hijacks. One clock: GSAP's ticker renders the R3F root
 * (frameloop="never") only when something changed.
 */
export default function InstrumentStage({ theme, onFail }: Props) {
  const layerRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<StageState>({
    progress: 0,
    velocity: 0,
    theme,
    frame: sceneFrame(0),
    paperRect: null,
    photo: null,
    fitVersion: 0,
    guard: false,
    ready: false,
  });
  const onFailRef = useRef(onFail);
  useEffect(() => {
    onFailRef.current = onFail;
  }, [onFail]);
  const dirtyRef = useRef(true);
  const measureRef = useRef<() => void>(() => {});

  // Theme changes: relight the scene and re-measure the still (the dark theme
  // frames it as an inset plate, so its position changes).
  useEffect(() => {
    stateRef.current.theme = theme;
    requestAnimationFrame(() => {
      measureRef.current();
      dirtyRef.current = true;
    });
  }, [theme]);

  useEffect(() => {
    const s = stateRef.current;
    const layer = layerRef.current;
    const stillHost = stillRef.current;
    const canvasWrap = canvasWrapRef.current;
    const hero = document.querySelector<HTMLElement>("[data-scene-start]");
    const demo = document.getElementById("demo");
    const art = document.querySelector<HTMLElement>("[data-scene-art]");
    const img = document.querySelector<HTMLImageElement>("[data-scene-img]");
    const paper = document.querySelector<HTMLElement>("[data-scene-paper]");
    const marks = document.querySelector<HTMLElement>("[data-scene-marks]");
    if (!layer || !stillHost || !canvasWrap || !hero || !demo || !art || !img || !paper) {
      onFailRef.current("error");
      return;
    }

    // A pinned copy of the still, so the photo → instrument hand-off happens in
    // place instead of the photo scrolling away mid-crossfade.
    const clone = art.cloneNode(true) as HTMLElement;
    clone.removeAttribute("data-scene-art");
    clone.querySelector("[data-scene-img]")?.removeAttribute("data-scene-img");
    clone.removeAttribute("id");
    // The photograph's warm studio backdrop, kept behind the procedural
    // instrument so the hand-off changes the object, not the whole picture.
    const backdrop = document.createElement("div");
    backdrop.className = styles.backdrop;
    stillHost.appendChild(backdrop);
    const photoHost = document.createElement("div");
    photoHost.className = styles.photo;
    photoHost.appendChild(clone);
    stillHost.appendChild(photoHost);
    let plateRect = { top: 0, left: 0, right: 0, bottom: 0 };

    const headerHeight = () => document.querySelector("header")?.getBoundingClientRect().height ?? 72;
    const debugView = new URLSearchParams(window.location.search).get("scene-debug");

    const measure = () => {
      const r = art.getBoundingClientRect();
      const restTop = r.top + window.scrollY; // viewport y when scrollY = 0
      plateRect = { top: restTop, left: r.left, right: r.right, bottom: restTop + r.height };
      Object.assign(backdrop.style, {
        left: `${r.left}px`,
        top: `${restTop}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
      });
      Object.assign(clone.style, {
        position: "absolute",
        left: `${r.left}px`,
        top: `${restTop}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
        right: "auto",
        bottom: "auto",
        margin: "0",
        visibility: "visible",
        aspectRatio: "auto",
      });
      // The camera is posed like the photograph, scaled to where the still is
      // actually drawn (object-fit/position included), at scroll position 0.
      const shown = displayedImageRect(img, img.getBoundingClientRect());
      s.photo = { x: shown.x, y: shown.y + window.scrollY, w: shown.w, h: shown.h };
      s.fitVersion += 1;
      dirtyRef.current = true;
    };
    measureRef.current = measure;
    measure();

    const trigger = ScrollTrigger.create({
      trigger: hero,
      start: () => `top ${headerHeight()}px`,
      endTrigger: demo,
      end: () => `top ${headerHeight()}px`,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        s.progress = self.progress;
        s.velocity = self.getVelocity();
        dirtyRef.current = true;
      },
      onRefresh: (self) => {
        s.progress = self.progress;
        measure();
      },
    });
    s.progress = trigger.progress;

    const fontsReady = document.fonts?.ready;
    let alive = true;
    fontsReady?.then(() => alive && ScrollTrigger.refresh());

    const resizeObserver = new ResizeObserver(() => {
      measure();
    });
    resizeObserver.observe(art);

    const applyDom = () => {
      const f = s.frame;
      const guard = s.guard;
      const visible = f.canvasOpacity > 0 || f.stillOpacity > 0;
      layer.style.visibility = visible ? "visible" : "hidden";
      photoHost.style.opacity = String(f.stillOpacity);
      backdrop.style.opacity = String(Math.max(f.backdrop, f.stillOpacity));
      canvasWrap.style.opacity = String(s.ready ? f.canvasOpacity : 0);
      // Dark theme frames the still as an inset plate: crop the instrument to
      // the same plate until the sheet lifts out of it.
      if (s.theme === "dark" && f.unclip < 1) {
        const k = 1 - f.unclip;
        const W = window.innerWidth;
        const H = window.innerHeight;
        canvasWrap.style.clipPath = `inset(${(plateRect.top * k).toFixed(1)}px ${((W - plateRect.right) * k).toFixed(1)}px ${((H - plateRect.bottom) * k).toFixed(1)}px ${(plateRect.left * k).toFixed(1)}px)`;
      } else {
        canvasWrap.style.clipPath = "none";
      }
      const reveal = guard ? 1 : f.sheetReveal;
      const ink = guard ? 1 : f.sheetInk;
      const shadow = guard ? 1 : f.sheetShadow;
      paper.style.setProperty("--sheet-reveal", String(reveal));
      paper.style.setProperty("--sheet-ink", String(ink));
      paper.style.setProperty("--sheet-shadow", String(shadow));
      marks?.style.setProperty("--sheet-marks", String(guard ? 0 : f.marks));
    };

    const tick = () => {
      // Until the first frame exists, keep trying: the R3F root mounts a few
      // frames after this effect runs.
      if (!dirtyRef.current && s.ready) return;
      dirtyRef.current = false;
      // Sub-pixel rounding at the anchor target must still count as "landed".
      const p = s.progress >= 0.998 ? 1 : s.progress;
      if (p > 0.86 && p < 1 && Math.abs(s.velocity) > GUARD_VELOCITY) s.guard = true;
      if (p < 0.8 || p >= 1) s.guard = false;
      // Dark theme: no flying sheet (see SceneOptions.transfer).
      let f = sceneFrame(p, { transfer: s.theme !== "dark" });
      // QA views of the hand-off (?scene-debug=model | overlay): show the
      // procedural instrument at the photograph's position instead of / over it.
      if (debugView === "model" && p < 0.06) f = { ...f, canvasOpacity: 1, stillOpacity: 0 };
      if (debugView === "overlay" && p < 0.06) f = { ...f, canvasOpacity: 0.5, stillOpacity: 1 };
      // Guarded landing: the bed has receded and the 3D sheet is hidden, so
      // there is nothing left to draw.
      s.frame = s.guard && p >= 0.9 ? { ...f, canvasOpacity: 0 } : f;
      s.paperRect = paper.getBoundingClientRect();
      applyDom();
      // Render only while the canvas is (about to be) visible, plus a first
      // priming frame so the hand-off has a picture ready.
      if (s.frame.canvasOpacity > 0 || !s.ready) advance(performance.now());
    };
    gsap.ticker.add(tick);

    const debug = new URLSearchParams(window.location.search).has("scene-debug");
    if (debug) {
      (window as unknown as { __scene?: unknown }).__scene = {
        state: s,
        setProgressForTest: (p: number) => {
          s.progress = p;
          dirtyRef.current = true;
        },
      };
    }

    return () => {
      alive = false;
      gsap.ticker.remove(tick);
      trigger.kill();
      resizeObserver.disconnect();
      clone.remove();
      backdrop.remove();
      photoHost.remove();
      for (const prop of ["--sheet-reveal", "--sheet-ink", "--sheet-shadow"]) paper.style.removeProperty(prop);
      marks?.style.removeProperty("--sheet-marks");
      if (document.documentElement.getAttribute("data-scene") === "live") {
        document.documentElement.setAttribute("data-scene", "pending");
      }
      if (debug) delete (window as unknown as { __scene?: unknown }).__scene;
    };
  }, []);

  const onFirstFrame = () => {
    stateRef.current.ready = true;
    document.documentElement.setAttribute("data-scene", "live");
    dirtyRef.current = true;
  };

  return (
    <div ref={layerRef} className={styles.layer} aria-hidden="true" data-scene-layer="">
      <div ref={stillRef} className={styles.still} />
      <div ref={canvasWrapRef} className={styles.canvas}>
        <SceneBoundary onError={() => onFailRef.current("error")}>
          <Canvas
            frameloop="never"
            dpr={[1, 1.5]}
            shadows="percentage"
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
            camera={{ fov: 24.6, near: 0.1, far: 80, position: [-6, 5, 11] }}
            onCreated={({ gl }) => {
              gl.toneMapping = NeutralToneMapping;
              gl.toneMappingExposure = 1;
              // three r18x removed PCFSoftShadowMap; PCF + shadow.radius softens.
              gl.shadowMap.type = PCFShadowMap;
              gl.setClearColor(0x000000, 0);
              gl.domElement.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
                onFailRef.current("context-lost");
              });
            }}
            style={{ pointerEvents: "none" }}
          >
            <Instrument stateRef={stateRef} onFirstFrame={onFirstFrame} />
          </Canvas>
        </SceneBoundary>
      </div>
    </div>
  );
}

/** Where the image is actually drawn inside an <img> with object-fit. */
function displayedImageRect(img: HTMLImageElement, box: DOMRect) {
  const nw = img.naturalWidth || 1774;
  const nh = img.naturalHeight || 887;
  const cs = getComputedStyle(img);
  const [px = 0.5, py = 0.5] = cs.objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
  const scale =
    cs.objectFit === "cover"
      ? Math.max(box.width / nw, box.height / nh)
      : cs.objectFit === "contain"
        ? Math.min(box.width / nw, box.height / nh)
        : box.width / nw;
  const w = nw * scale;
  const h = nh * scale;
  return { x: box.left + (box.width - w) * px, y: box.top + (box.height - h) * py, w, h };
}

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
