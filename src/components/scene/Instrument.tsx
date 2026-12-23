"use client";

/* eslint-disable react-hooks/immutability --
 * three.js scene objects (scene, materials, camera) are imperative and are
 * mutated once per rendered frame inside useFrame, which is the documented
 * React Three Fiber pattern. React Compiler is not enabled for this project,
 * and nothing here feeds back into React render output. Scoped to this file.
 */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PMREMGenerator,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  ShadowMaterial,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PLATE_SPREAD, lerp, type SceneFrame } from "./choreography";

/** Where the hero still is drawn, in viewport px at scrollY = 0. */
export interface PhotoRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StageState {
  progress: number;
  velocity: number;
  theme: "light" | "dark";
  frame: SceneFrame;
  paperRect: DOMRect | null;
  photo: PhotoRect | null;
  fitVersion: number;
  guard: boolean;
  ready: boolean;
  /** Projected screen rect of the 3D sheet while landing (p ≥ 0.85), for QA. */
  sheetScreenRect?: { left: number; top: number; right: number; bottom: number } | null;
}

/* ---------------------------------------------------------------------------
 * Camera and proportions solved from Codex's hero still.
 *
 * 17 landmarks (bed corners, pin top/base, the three plate tops, slot blocks,
 * the paper's leading edge) were measured on art/instrument-hero.png and fitted
 * jointly for camera pose and model proportions with Levenberg–Marquardt
 * (11 px RMS on the 887 px master, bed depth fixed at 2.6 units). At the
 * photo-to-model hand-off the camera reproduces the photograph's framing:
 * same yaw, elevation, focal length and principal point, scaled to wherever
 * the still is drawn on screen.
 * ------------------------------------------------------------------------- */
const PHOTO = { w: 1774, h: 887, f: 4000, cx: 1234.8, cy: 441.2 };
const CAM = { yaw: 38.06, elev: 18.66, dist: 17.93 };
const TARGET = new Vector3(0, 0.92, 0);

/* World units (≈ 10 cm). */
const BED = { len: 2.71, depth: 2.6, h: 0.2, bar: 0.22 };
const PLATE = { w: 2.66, h: 1.89, t: 0.05, rail: 0.045 };
const PLATE_X = [-0.5, 0.23, 0.97];
const SLOT = { w: 0.24, h: 0.31 };
const PIN = { x: -1.07, h: 0.305 };
const FRONT_Z = BED.depth / 2 - BED.bar / 2;
/* The paper enters past the bed's left end and runs through all three plates.
   (The photograph's tip reaches x = -1.91; the still crops/masks it there, so
   the model's entry stops at -1.55, inside the visible region.) */
const PAPER = { y: BED.h + 0.856, x0: -1.55, x1: 1.49, width: 1.646 };

const SHEET = { w: 1.5, h: 2.0 }; // 3:4 — the HTML sheet's aspect
const SHEET_REST = new Vector3((PAPER.x0 + PAPER.x1) / 2, PAPER.y, 0);
const SHEET_REST_SCALE = { x: PAPER.width / SHEET.w, y: (PAPER.x1 - PAPER.x0) / SHEET.h };

const ELEV_TILT = 5; // "camera eases 5° toward top-down" during the scan
const GLASS_OPACITY = 0.14;

/* Sheet resting flat, face up, its long side along the bed (local +Y → +X). */
const REST_QUAT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
REST_QUAT.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2));

const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Pose the camera like the photograph: fitted yaw/elevation/distance, with the
 * focal length and principal point scaled to the still's on-screen size.
 */
function poseCamera(cam: PerspectiveCamera, W: number, H: number, photo: PhotoRect | null, tilt: number) {
  const e = rad(CAM.elev + ELEV_TILT * tilt);
  const yaw = rad(CAM.yaw);
  const dist = CAM.dist * lerp(1, 0.97, tilt);
  cam.position.set(
    TARGET.x - Math.sin(yaw) * Math.cos(e) * dist,
    TARGET.y + Math.sin(e) * dist,
    TARGET.z + Math.cos(yaw) * Math.cos(e) * dist,
  );
  cam.up.set(0, 1, 0);
  cam.lookAt(TARGET);
  cam.updateMatrixWorld(true);

  // Without a measured still, frame as if it filled the viewport height on the right.
  const p = photo ?? { w: H * 2, h: H, x: W - H * 2, y: 0 };
  const s = p.w / PHOTO.w;
  const focal = PHOTO.f * s;
  const fov = (2 * Math.atan(H / (2 * focal)) * 180) / Math.PI;
  const px = p.x + PHOTO.cx * s;
  const py = p.y + PHOTO.cy * s;
  const v = cam.view;
  if (cam.fov !== fov || !v || v.fullWidth !== W || v.fullHeight !== H || v.offsetX !== W / 2 - px || v.offsetY !== H / 2 - py) {
    cam.fov = fov;
    cam.aspect = W / H;
    cam.setViewOffset(W, H, W / 2 - px, H / 2 - py, W, H);
    cam.updateProjectionMatrix();
  }
}

function radialTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.62)");
  grad.addColorStop(0.5, "rgba(0,0,0,0.26)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

/** A soft rectangular shadow (layered insets; no canvas filter needed). */
function dropShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 240;
  const g = c.getContext("2d")!;
  const steps = 22;
  for (let i = 0; i < steps; i++) {
    g.fillStyle = `rgba(0,0,0,${0.045})`;
    g.fillRect(8 + i * 1.6, 8 + i * 1.6, c.width - 16 - i * 3.2, c.height - 16 - i * 3.2);
  }
  return new CanvasTexture(c);
}

/*
 * The instrument always sits on the photograph's warm backdrop (masked in the
 * light theme, an inset plate in the dark theme), so one studio rig lights it
 * in both themes. Theme-specific values only affect the sheet's flight over
 * the page.
 */
const STUDIO = { key: 2.4, fill: 0.7, rim: 0.4, env: 1.0, shadow: 0.16, blob: 0.62, keyColor: "#fff3e4" };
const LIGHTING = {
  light: { ...STUDIO, glow: NormalBlending, edge: "#c2b8a6", edgeOpacity: 0.95, drop: 0.32 },
  dark: { ...STUDIO, glow: AdditiveBlending, edge: "#e6dccb", edgeOpacity: 0.55, drop: 0.55 },
} as const;

interface Props {
  stateRef: RefObject<StageState>;
  onFirstFrame: () => void;
}

export function Instrument({ stateRef, onFirstFrame }: Props) {
  const { gl, scene, camera, size } = useThree();
  const cam = camera as PerspectiveCamera;

  const bed = useRef<Group>(null);
  const plates = useRef<(Group | null)[]>([]);
  const sheet = useRef<Group>(null);
  const lit = useRef<Mesh>(null);
  const flat = useRef<Mesh>(null);
  const edgeMesh = useRef<Mesh>(null);
  const dropMesh = useRef<Mesh>(null);
  const scan = useRef<Mesh>(null);
  const glow = useRef<Mesh>(null);
  const key = useRef<DirectionalLight>(null);
  const fill = useRef<DirectionalLight>(null);
  const rim = useRef<DirectionalLight>(null);

  const applied = useRef<{ theme: string | null; first: boolean }>({ theme: null, first: true });

  const geo = useMemo(
    () => ({
      barX: new RoundedBoxGeometry(BED.len, BED.h, BED.bar, 3, 0.018),
      barZ: new RoundedBoxGeometry(BED.bar, BED.h, BED.depth - 2 * BED.bar + 0.01, 3, 0.018),
      rod: new CylinderGeometry(0.036, 0.036, BED.len - 0.42, 24),
      foot: new CylinderGeometry(0.07, 0.07, 0.05, 24),
      screw: new CylinderGeometry(0.04, 0.04, 0.008, 20),
      glass: new RoundedBoxGeometry(PLATE.t, PLATE.h, PLATE.w, 2, 0.01),
      topRail: new RoundedBoxGeometry(PLATE.t + 0.03, PLATE.rail, PLATE.w + 0.02, 2, 0.012),
      sideRail: new RoundedBoxGeometry(PLATE.t + 0.03, PLATE.h, PLATE.rail, 2, 0.012),
      slot: new RoundedBoxGeometry(SLOT.w, SLOT.h, SLOT.w, 2, 0.02),
      pin: new CapsuleGeometry(0.045, 0.22, 6, 20),
      collar: new CylinderGeometry(0.058, 0.058, 0.016, 24),
      sheet: new PlaneGeometry(SHEET.w, SHEET.h),
      unit: new PlaneGeometry(1, 1),
      ground: new PlaneGeometry(40, 40),
      blob: new PlaneGeometry(6, 4.6),
    }),
    [],
  );

  const mat = useMemo(() => {
    const blobTex = radialTexture();
    const dropTex = dropShadowTexture();
    return {
      // Dark, brushed gunmetal like the photograph (bevels catch the light).
      graphite: new MeshStandardMaterial({ color: "#5c5e5b", metalness: 0.45, roughness: 0.38 }),
      graphiteDark: new MeshStandardMaterial({ color: "#515350", metalness: 0.45, roughness: 0.4 }),
      steel: new MeshStandardMaterial({ color: "#d4d6d1", metalness: 1, roughness: 0.28 }),
      steelDark: new MeshStandardMaterial({ color: "#8d8f8a", metalness: 1, roughness: 0.34 }),
      // Plate frames: more specular than the bed, so their bevels read as machined edges.
      rail: new MeshStandardMaterial({ color: "#6a6c68", metalness: 0.8, roughness: 0.28 }),
      pin: new MeshStandardMaterial({ color: "#c63a1f", metalness: 0, roughness: 0.36 }),
      // Low-opacity glass with clear-coat reflections. Transmission is avoided:
      // on a transparent canvas it has no page behind it to refract.
      glass: new MeshPhysicalMaterial({
        color: new Color("#bfd3ca"),
        metalness: 0,
        roughness: 0.1,
        transparent: true,
        opacity: GLASS_OPACITY,
        depthWrite: false,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        specularIntensity: 1,
        envMapIntensity: 0.9,
        side: DoubleSide,
      }),
      paperLit: new MeshStandardMaterial({ color: "#e2dacb", roughness: 0.9, metalness: 0, side: DoubleSide }),
      paperFlat: new MeshBasicMaterial({
        color: "#fffcf5",
        toneMapped: false,
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
        side: DoubleSide,
      }),
      edge: new MeshBasicMaterial({ color: "#c2b8a6", toneMapped: false, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }),
      drop: new MeshBasicMaterial({ map: dropTex, color: "#000000", toneMapped: false, transparent: true, opacity: 0, depthWrite: false }),
      scan: new MeshBasicMaterial({ color: "#ff8a2a", toneMapped: false, transparent: true, depthWrite: false, opacity: 0 }),
      glow: new MeshBasicMaterial({ color: "#ffb15e", toneMapped: false, transparent: true, depthWrite: false, opacity: 0 }),
      ground: new ShadowMaterial({ opacity: 0.14, transparent: true }),
      blob: new MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.62, toneMapped: false }),
      blobTex,
      dropTex,
    };
  }, []);

  /** Opaque materials that become transparent only while fading out. */
  const fadeable = useMemo<Material[]>(() => [mat.graphite, mat.graphiteDark, mat.steel, mat.steelDark, mat.rail, mat.pin], [mat]);

  // Restrained reflections from a procedural room (no downloaded HDRs).
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      room.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        (m.material as Material | undefined)?.dispose?.();
      });
    };
  }, [gl, scene]);

  // Dispose everything we created by hand.
  useEffect(
    () => () => {
      for (const g of Object.values(geo) as BufferGeometry[]) g.dispose();
      for (const [k, m] of Object.entries(mat)) {
        if (k === "blobTex" || k === "dropTex") (m as CanvasTexture).dispose();
        else (m as Material).dispose();
      }
    },
    [geo, mat],
  );

  // Scratch objects for the per-frame solve.
  const tmp = useMemo(
    () => ({
      ray: new Raycaster(),
      plane: new Plane(),
      ndc: new Vector2(),
      fwd: new Vector3(),
      p0: new Vector3(),
      tl: new Vector3(),
      tr: new Vector3(),
      bl: new Vector3(),
      center: new Vector3(),
      q: new Quaternion(),
      a: new Vector3(),
      b: new Vector3(),
      c: new Vector3(),
    }),
    [],
  );

  /** Screen pixels per sheet-local unit along local X and Y. */
  const pxPerLocal = (W: number, H: number) => {
    const sh = sheet.current!;
    sh.updateMatrixWorld(true);
    tmp.a.set(0, 0, 0).applyMatrix4(sh.matrixWorld).project(cam);
    tmp.b.set(0.1, 0, 0).applyMatrix4(sh.matrixWorld).project(cam);
    tmp.c.set(0, 0.1, 0).applyMatrix4(sh.matrixWorld).project(cam);
    const px = (u: Vector3) => Math.hypot(((u.x - tmp.a.x) * W) / 2, ((u.y - tmp.a.y) * H) / 2) / 0.1;
    return { x: px(tmp.b), y: px(tmp.c) };
  };

  useFrame(() => {
    const s = stateRef.current;
    const f = s.frame;
    const W = size.width;
    const H = size.height;
    const L = LIGHTING[s.theme];

    // 1. Camera: the photograph's framing, tilting 5° toward top-down during the scan.
    poseCamera(cam, W, H, s.photo, f.tilt);

    // 2. Theme lighting.
    if (applied.current.theme !== s.theme) {
      if (key.current) {
        key.current.intensity = L.key;
        key.current.color.set(L.keyColor);
      }
      if (fill.current) fill.current.intensity = L.fill;
      if (rim.current) rim.current.intensity = L.rim;
      scene.environmentIntensity = L.env;
      mat.glow.blending = L.glow;
      mat.glow.needsUpdate = true;
      mat.edge.color.set(L.edge);
      applied.current.theme = s.theme;
    }

    // 3. Plates move apart along their shared normal (leftward, so the last plate stays on the bed).
    plates.current.forEach((g, i) => {
      if (g) g.position.x = PLATE_X[i] - PLATE_SPREAD[i] * PLATE.w * f.spread;
    });

    // 4. Bed and plates recede and fade during the transfer.
    if (bed.current) {
      bed.current.position.set(0, -0.9 * f.recede, -1.8 * f.recede);
      bed.current.visible = f.recede < 0.999;
    }
    const fading = f.recede > 0.001;
    for (const m of fadeable) {
      if (m.transparent !== fading) {
        m.transparent = fading;
        m.needsUpdate = true;
      }
      m.opacity = 1 - f.recede;
    }
    mat.glass.opacity = GLASS_OPACITY * (1 - f.recede);
    mat.ground.opacity = L.shadow * (1 - f.recede);
    mat.blob.opacity = L.blob * (1 - f.recede);

    // 5. The sheet: rest pose → pose aligned with the HTML sheet's rect.
    const sh = sheet.current;
    if (sh) {
      let sx = SHEET_REST_SCALE.x;
      let sy = SHEET_REST_SCALE.y;
      tmp.q.copy(REST_QUAT);
      tmp.center.copy(SHEET_REST);
      const rect = s.paperRect;
      if (f.flight > 0 && rect && rect.width > 0) {
        // Plane facing the camera at a depth where the sheet keeps ~unit scale.
        const depth = (SHEET.w * H) / (2 * Math.tan(rad(cam.fov) / 2) * rect.width);
        cam.getWorldDirection(tmp.fwd);
        tmp.p0.copy(cam.position).addScaledVector(tmp.fwd, depth);
        tmp.plane.setFromNormalAndCoplanarPoint(tmp.fwd, tmp.p0);
        const hit = (x: number, y: number, out: Vector3) => {
          tmp.ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
          tmp.ray.setFromCamera(tmp.ndc, cam);
          return tmp.ray.ray.intersectPlane(tmp.plane, out);
        };
        const ok =
          hit(rect.left, rect.top, tmp.tl) &&
          hit(rect.right, rect.top, tmp.tr) &&
          hit(rect.left, rect.bottom, tmp.bl) &&
          hit(rect.left + rect.width / 2, rect.top + rect.height / 2, tmp.a);
        if (ok) {
          const w = tmp.tl.distanceTo(tmp.tr);
          const h = tmp.tl.distanceTo(tmp.bl);
          tmp.center.lerpVectors(SHEET_REST, tmp.a, f.flight);
          tmp.center.y += f.lift;
          tmp.q.slerpQuaternions(REST_QUAT, cam.quaternion, f.flight);
          sx = lerp(SHEET_REST_SCALE.x, w / SHEET.w, f.flight);
          sy = lerp(SHEET_REST_SCALE.y, h / SHEET.h, f.flight);
        }
      }
      sh.position.copy(tmp.center);
      sh.quaternion.copy(tmp.q);
      sh.scale.set(sx, sy, 1);

      // Record where the sheet lands on screen, so tests can verify the
      // hand-off to the HTML sheet is within 2 px (DESIGN.md acceptance).
      if (s.progress >= 0.85) {
        sh.updateMatrixWorld(true);
        let l = Infinity;
        let t = Infinity;
        let r = -Infinity;
        let b = -Infinity;
        for (const [cx, cy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          tmp.b.set((cx * SHEET.w) / 2, (cy * SHEET.h) / 2, 0).applyMatrix4(sh.matrixWorld).project(cam);
          const x = (tmp.b.x * 0.5 + 0.5) * W;
          const y = (-tmp.b.y * 0.5 + 0.5) * H;
          l = Math.min(l, x);
          r = Math.max(r, x);
          t = Math.min(t, y);
          b = Math.max(b, y);
        }
        s.sheetScreenRect = { left: l, top: t, right: r, bottom: b };
      } else {
        s.sheetScreenRect = null;
      }

      const landed = s.progress >= 0.9;
      sh.visible = !s.guard && (f.sheet3dOpacity > 0.001 || f.drop > 0.001);
      if (lit.current) lit.current.visible = !landed;
      if (flat.current) flat.current.visible = f.sheet3dOpacity > 0.001;
      mat.paperFlat.opacity = landed ? f.sheet3dOpacity : f.flatten;

      // 6. Keep the travelling sheet legible: a ~1.5 px perimeter and a soft
      //    drop shadow that hands over to the HTML sheet's own shadow.
      const em = edgeMesh.current;
      const dm = dropMesh.current;
      if (em && dm) {
        em.visible = f.edge > 0.001;
        dm.visible = f.drop > 0.001;
        if (em.visible || dm.visible) {
          const ppl = pxPerLocal(W, H);
          const bx = ppl.x > 0 ? 1.5 / ppl.x : 0.01;
          const by = ppl.y > 0 ? 1.5 / ppl.y : 0.01;
          em.scale.set(SHEET.w + 2 * bx, SHEET.h + 2 * by, 1);
          mat.edge.opacity = L.edgeOpacity * f.edge;
          // Shadow sits behind the sheet, offset ~10 px downward on screen.
          const down = ppl.y > 0 ? 10 / ppl.y : 0.05;
          dm.position.set(0, -down, -0.02);
          dm.scale.set(SHEET.w + (2 * 26) / Math.max(ppl.x, 1), SHEET.h + (2 * 26) / Math.max(ppl.y, 1), 1);
          mat.drop.opacity = L.drop * f.drop;
        }
      }

      // 7. One warm 2px scan line across the sheet.
      const sc = scan.current;
      const gw = glow.current;
      if (sc && gw) {
        const on = f.scan !== null && f.scanOpacity > 0.001;
        sc.visible = on;
        gw.visible = on;
        if (on) {
          const y = lerp(-SHEET.h / 2, SHEET.h / 2, f.scan!);
          sc.position.set(0, y, 0.004);
          gw.position.set(0, y, 0.003);
          // Keep the line ~2 px thick on screen whatever the camera does.
          const ppl = pxPerLocal(W, H);
          const thickness = ppl.y > 0 ? 2 / ppl.y : 0.01;
          sc.scale.set(SHEET.w, thickness, 1);
          gw.scale.set(SHEET.w, thickness * 9, 1);
          mat.scan.opacity = 0.95 * f.scanOpacity;
          mat.glow.opacity = (s.theme === "dark" ? 0.35 : 0.22) * f.scanOpacity;
        }
      }
    }

    if (applied.current.first) {
      applied.current.first = false;
      queueMicrotask(onFirstFrame);
    }
  });

  const halfL = BED.len / 2;
  const halfD = BED.depth / 2;
  return (
    <>
      <group ref={bed}>
        {/* Bed: front and back bars run the full length; side bars sit between them. */}
        <mesh geometry={geo.barX} material={mat.graphite} position={[0, BED.h / 2, FRONT_Z]} castShadow receiveShadow />
        <mesh geometry={geo.barX} material={mat.graphite} position={[0, BED.h / 2, -FRONT_Z]} castShadow receiveShadow />
        <mesh geometry={geo.barZ} material={mat.graphiteDark} position={[-halfL + BED.bar / 2, BED.h / 2, 0]} castShadow receiveShadow />
        <mesh geometry={geo.barZ} material={mat.graphiteDark} position={[halfL - BED.bar / 2, BED.h / 2, 0]} castShadow receiveShadow />
        {[0.78, -0.55].map((z) => (
          <mesh key={z} geometry={geo.rod} material={mat.steel} position={[0, 0.11, z]} rotation={[0, 0, Math.PI / 2]} castShadow />
        ))}
        {[
          [-halfL + 0.13, halfD - 0.13],
          [halfL - 0.13, halfD - 0.13],
          [-halfL + 0.13, -halfD + 0.13],
          [halfL - 0.13, -halfD + 0.13],
        ].map(([x, z]) => (
          <mesh key={`${x}${z}`} geometry={geo.foot} material={mat.steelDark} position={[x, -0.025, z]} />
        ))}
        {/* Screws on the bar end faces, as in the photograph. */}
        {[
          [-halfL - 0.004, FRONT_Z],
          [halfL + 0.004, FRONT_Z],
          [-halfL - 0.004, -FRONT_Z],
          [halfL + 0.004, -FRONT_Z],
        ].map(([x, z]) => (
          <mesh key={`s${x}${z}`} geometry={geo.screw} material={mat.steelDark} position={[x, BED.h / 2, z]} rotation={[0, 0, Math.PI / 2]} />
        ))}
        {/* Vermilion registration pin on the front bar, small dark collar. */}
        <mesh geometry={geo.collar} material={mat.steelDark} position={[PIN.x, BED.h + 0.008, FRONT_Z]} />
        <mesh geometry={geo.pin} material={mat.pin} position={[PIN.x, BED.h + PIN.h / 2, FRONT_Z]} castShadow />

        {/* Three optical plates in slim graphite rails: reading, checking, routing. */}
        {PLATE_X.map((x, i) => (
          <group
            key={x}
            ref={(el) => {
              plates.current[i] = el;
            }}
            position={[x, 0, 0]}
          >
            <mesh geometry={geo.glass} material={mat.glass} position={[0, BED.h + PLATE.h / 2, 0]} />
            <mesh geometry={geo.topRail} material={mat.rail} position={[0, BED.h + PLATE.h + PLATE.rail / 2 - 0.01, 0]} castShadow />
            <mesh geometry={geo.sideRail} material={mat.rail} position={[0, BED.h + PLATE.h / 2, PLATE.w / 2]} castShadow />
            <mesh geometry={geo.sideRail} material={mat.rail} position={[0, BED.h + PLATE.h / 2, -PLATE.w / 2]} castShadow />
            <mesh geometry={geo.slot} material={mat.graphite} position={[0, BED.h + SLOT.h / 2, FRONT_Z]} castShadow />
            <mesh geometry={geo.slot} material={mat.graphite} position={[0, BED.h + SLOT.h / 2, -FRONT_Z]} castShadow />
          </group>
        ))}
        <mesh geometry={geo.ground} material={mat.ground} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow />
        {/* Grounded contact shadow, nudged away from the upper-left key light. */}
        <mesh geometry={geo.blob} material={mat.blob} rotation={[-Math.PI / 2, 0, 0]} position={[0.18, -0.045, -0.12]} renderOrder={-1} />
      </group>

      {/* The sheet. Lit while in the instrument; flat (unlit, #FFFCF5) as it lands. */}
      <group ref={sheet}>
        <mesh ref={dropMesh} geometry={geo.unit} material={mat.drop} renderOrder={8} visible={false} />
        <mesh ref={edgeMesh} geometry={geo.unit} material={mat.edge} position={[0, 0, -0.0015]} renderOrder={9} visible={false} />
        <mesh ref={lit} geometry={geo.sheet} material={mat.paperLit} castShadow receiveShadow />
        <mesh ref={flat} geometry={geo.sheet} material={mat.paperFlat} renderOrder={10} />
        <mesh ref={glow} geometry={geo.unit} material={mat.glow} renderOrder={11} visible={false} />
        <mesh ref={scan} geometry={geo.unit} material={mat.scan} renderOrder={12} visible={false} />
      </group>

      <directionalLight
        ref={key}
        position={[-4.5, 7.5, 5]}
        intensity={LIGHTING.light.key}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <directionalLight ref={fill} position={[6, 3, 2]} intensity={LIGHTING.light.fill} color="#eef2ff" />
      <directionalLight ref={rim} position={[2.5, 4, -6]} intensity={LIGHTING.light.rim} color="#ffffff" />
    </>
  );
}
