"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useMediaQuery, useMotion, useTheme } from "@/lib/preferences";

/* Three.js, R3F and GSAP live in this chunk; it is requested only after the
   page is idle and only on screens that will actually run the scene. */
const InstrumentStage = dynamic(() => import("./InstrumentStage"), { ssr: false });

type FailReason = "webgl" | "memory" | "context-lost" | "error" | "transfer";

/** Device checks that need the browser; run once, after idle. */
function environmentProblem(): FailReason | null {
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory < 4) return "memory";
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency < 4) return "memory";
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "webgl";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return "webgl";
  }
  return null;
}

/**
 * Decides whether the procedural instrument runs, and keeps <html data-scene>
 * truthful: "pending" (layout reserved, still showing), "live" (scene owns
 * the still and the sheet) or "static" (still image + plain HTML demo).
 */
export function SceneController() {
  const motion = useMotion();
  const theme = useTheme();
  const roomy = useMediaQuery("(min-width: 1024px) and (min-height: 600px)", false);
  const [problem, setProblem] = useState<FailReason | null>(null);
  const [cleared, setCleared] = useState(false);

  const wanted = motion.known && roomy && !motion.reduced && !motion.saveData && problem === null;

  // Reflect the decision on <html>. "live" is set by the stage itself.
  useEffect(() => {
    if (!motion.known) return;
    const root = document.documentElement;
    if (!wanted) {
      root.setAttribute("data-scene", "static");
      root.setAttribute("data-scene-reason", problem ?? (motion.reduced ? "reduced-motion" : motion.saveData ? "save-data" : "viewport"));
    } else if (root.getAttribute("data-scene") !== "live") {
      root.setAttribute("data-scene", "pending");
      root.removeAttribute("data-scene-reason");
    }
  }, [wanted, motion.known, motion.reduced, motion.saveData, problem]);

  useEffect(
    () => () => {
      document.documentElement.removeAttribute("data-scene");
      document.documentElement.removeAttribute("data-scene-reason");
    },
    [],
  );

  // Off the critical path: probe the device and load the chunk when idle.
  useEffect(() => {
    if (!wanted || cleared) return;
    const run = () => {
      const p = environmentProblem();
      if (p) setProblem(p);
      else setCleared(true);
    };
    const idle = typeof window.requestIdleCallback === "function";
    if (idle) {
      const id = window.requestIdleCallback(run, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(run, 700);
    return () => clearTimeout(id);
  }, [wanted, cleared]);

  if (!wanted || !cleared) return null;
  return <InstrumentStage theme={theme.resolved} onFail={(reason) => setProblem(reason)} />;
}
