import { ART, fallbackSrc, srcSet } from "@/content/art";
import type { Project } from "@/content/projects";
import styles from "./ProjectArt.module.css";

interface Props {
  project: Project;
  sizes: string;
  /** Decorative when an adjacent caption already describes the image. */
  decorative?: boolean;
  priority?: boolean;
  className?: string;
}

/** Project still (16:10 frame). Falls back to an original SVG illustration. */
export function ProjectArt({ project, sizes, decorative = false, priority = false, className }: Props) {
  const frameClass = [styles.frame, className].filter(Boolean).join(" ");
  if (!project.art) {
    return (
      <div className={frameClass} data-art="illustration">
        <ProjectIllustration slug={project.slug} decorative={decorative} />
        <span className={styles.note} aria-hidden="true">
          Illustration
        </span>
      </div>
    );
  }
  const image = ART[project.art];
  return (
    <div className={frameClass} data-art={project.art}>
      <picture>
        <source type="image/avif" srcSet={srcSet(image, "avif")} sizes={sizes} />
        <source type="image/webp" srcSet={srcSet(image, "webp")} sizes={sizes} />
        <img
          src={fallbackSrc(image)}
          srcSet={srcSet(image, "jpg")}
          sizes={sizes}
          width={image.width}
          height={image.height}
          alt={decorative ? "" : image.alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          style={{ objectPosition: image.focus }}
        />
      </picture>
      <span className={styles.note} aria-hidden="true">
        Concept art
      </span>
    </div>
  );
}

/* Shared studio palette: the photographs' warm backdrop, graphite and paper. */
function StudioDefs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-bg`} cx="18%" cy="12%" r="125%">
        <stop offset="0" style={{ stopColor: "var(--art-bg-0, #f2e2d3)" }} />
        <stop offset="0.42" style={{ stopColor: "var(--art-bg-1, #e9d9cb)" }} />
        <stop offset="0.74" style={{ stopColor: "var(--art-bg-2, #e3d2c3)" }} />
        <stop offset="1" style={{ stopColor: "var(--art-bg-3, #d8c7b6)" }} />
      </radialGradient>
      <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--art-metal-0, #6f716d)" }} />
        <stop offset="0.55" style={{ stopColor: "var(--art-metal-1, #4c4e4b)" }} />
        <stop offset="1" style={{ stopColor: "var(--art-metal-2, #3a3c39)" }} />
      </linearGradient>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fdf9f1" />
        <stop offset="1" stopColor="#e9e1d1" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#eef6f1" stopOpacity="0.85" />
        <stop offset="1" stopColor="#cfe2d8" stopOpacity="0.55" />
      </linearGradient>
      <filter id={`${id}-soft`} x="-20%" y="-50%" width="140%" height="200%">
        <feGaussianBlur stdDeviation="16" />
      </filter>
      <filter id={`${id}-softer`} x="-20%" y="-50%" width="140%" height="200%">
        <feGaussianBlur stdDeviation="7" />
      </filter>
    </defs>
  );
}

/** A numbered marker matching the walkthrough below the drawing. */
function Marker({ x, y, n, toX, toY }: { x: number; y: number; n: number; toX: number; toY: number }) {
  return (
    <g>
      <path d={`M${x} ${y - 30} L${toX} ${toY}`} style={{ stroke: "var(--art-line, #3a3c39)" }} strokeWidth="2" strokeDasharray="4 6" />
      <circle cx={x} cy={y} r="26" fill="#fffcf5" stroke="#2f312e" strokeWidth="3" />
      <text x={x} y={y + 8} textAnchor="middle" fontFamily="ui-monospace, Consolas, monospace" fontSize="24" fontWeight="700" fill="#2f312e">
        {String(n).padStart(2, "0")}
      </text>
    </g>
  );
}

/** A sheet of paper lying on a surface (simple parallelogram with a fold shadow). */
function Sheet({ x, y, w, h, lines = 0, id }: { x: number; y: number; w: number; h: number; lines?: number; id: string }) {
  const skew = h * 0.42;
  return (
    <g>
      <path d={`M${x + 10} ${y + h + 12} l${w} 0 l${skew} ${-h} l${-w} 0 z`} fill="#000" opacity="0.18" filter={`url(#${id}-softer)`} />
      <path d={`M${x} ${y + h} l${w} 0 l${skew} ${-h} l${-w} 0 z`} fill={`url(#${id}-paper)`} stroke="#bdb29f" strokeWidth="1.5" />
      {Array.from({ length: lines }).map((_, i) => (
        <path
          key={i}
          d={`M${x + skew * ((i + 1.4) / (lines + 2)) + 18} ${y + h - (h * (i + 1.4)) / (lines + 2)} l${w * (i === lines - 1 ? 0.45 : 0.7)} 0`}
          stroke="#a49a88"
          strokeWidth="5"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

/**
 * Original illustrations for projects without a generated still, drawn in the
 * photographs' language: warm studio backdrop, machined graphite with lit
 * edges, paper, contact shadows and one vermilion registration point.
 * Numbered markers match the walkthrough steps. Illustrative only.
 */
export function ProjectIllustration({ slug, decorative = false }: { slug: string; decorative?: boolean }) {
  const a11y = (label: string) => (decorative ? { "aria-hidden": true as const } : { role: "img" as const, "aria-label": label });

  if (slug === "workflow-agents") {
    const id = "ill-agents";
    return (
      <svg
        viewBox="0 0 1600 1000"
        className={styles.svg}
        preserveAspectRatio="xMidYMid slice"
        {...a11y("An approval path: a sheet passes trigger, plan and tool steps, waits at a graphite gate with a red registration point, then is recorded.")}
      >
        <StudioDefs id={id} />
        <rect width="1600" height="1000" fill={`url(#${id}-bg)`} />
        {/* Track */}
        <ellipse cx="800" cy="702" rx="700" ry="30" fill="#000" opacity="0.12" filter={`url(#${id}-soft)`} />
        <rect x="110" y="640" width="1380" height="44" fill={`url(#${id}-metal)`} />
        <rect x="110" y="640" width="1380" height="5" fill="#9a9c97" />
        {/* 01 trigger: a sheet arriving */}
        <Sheet id={id} x={150} y={470} w={170} h={120} />
        {/* 02 plan: a sheet with structured lines */}
        <Sheet id={id} x={400} y={510} w={170} h={110} lines={3} />
        {/* 03 act through tools: a press over the sheet */}
        <Sheet id={id} x={660} y={510} w={170} h={110} lines={2} />
        <rect x="712" y="330" width="96" height="150" fill={`url(#${id}-metal)`} />
        <rect x="712" y="330" width="96" height="6" fill="#a3a5a0" />
        <rect x="700" y="470" width="120" height="26" fill="#3a3c39" />
        {/* 04 the gate: the focal step — the run pauses here for a person */}
        <ellipse cx="1050" cy="660" rx="170" ry="26" fill="#000" opacity="0.22" filter={`url(#${id}-soft)`} />
        <Sheet id={id} x={880} y={515} w={160} h={105} lines={2} />
        <rect x="1000" y="250" width="46" height="400" fill={`url(#${id}-metal)`} />
        <rect x="1130" y="250" width="46" height="400" fill={`url(#${id}-metal)`} />
        <rect x="984" y="226" width="208" height="40" fill={`url(#${id}-metal)`} />
        <rect x="984" y="226" width="208" height="6" fill="#a3a5a0" />
        <rect x="1000" y="250" width="6" height="400" fill="#8c8e89" />
        <rect x="1130" y="250" width="6" height="400" fill="#8c8e89" />
        {/* pause bars between the posts */}
        <rect x="1063" y="380" width="16" height="96" fill="#2f312e" />
        <rect x="1097" y="380" width="16" height="96" fill="#2f312e" />
        {/* the single vermilion registration point */}
        <rect x="1080" y="176" width="16" height="50" fill="#9a9c97" />
        <circle cx="1088" cy="166" r="22" fill="#c83b20" />
        <circle cx="1081" cy="158" r="6" fill="#ec8a6f" opacity="0.7" />
        {/* 05 record: a short stack after the gate */}
        <Sheet id={id} x={1250} y={540} w={170} h={90} />
        <Sheet id={id} x={1254} y={520} w={170} h={90} />
        <Sheet id={id} x={1258} y={500} w={170} h={90} lines={2} />
        <Marker x={235} y={830} n={1} toX={235} toY={690} />
        <Marker x={485} y={830} n={2} toX={485} toY={690} />
        <Marker x={745} y={830} n={3} toX={745} toY={690} />
        <Marker x={1088} y={830} n={4} toX={1088} toY={690} />
        <Marker x={1340} y={830} n={5} toX={1340} toY={690} />
      </svg>
    );
  }

  // saas-platform: layered load
  const id = "ill-platform";
  const layer = (i: number) => {
    const y = 210 + i * 112;
    const x = 420 + i * 16;
    const w = 560;
    const d = 210; // depth (isometric offset)
    const top = `M${x} ${y + 80} L${x + d} ${y} L${x + d + w} ${y} L${x + w} ${y + 80} Z`;
    const isBase = i === 4;
    return (
      <g key={i}>
        <path d={top} fill={isBase ? `url(#${id}-metal)` : `url(#${id}-glass)`} style={{ stroke: "var(--art-rim, #3e403d)" }} strokeWidth={isBase ? 0 : 5} />
        {!isBase ? <path d={`M${x} ${y + 80} L${x + w} ${y + 80}`} stroke="#9a9c97" strokeWidth="3" /> : null}
        {isBase ? <path d={`M${x} ${y + 80} L${x + w} ${y + 80} L${x + w} ${y + 118} L${x} ${y + 118} Z`} fill="#3a3c39" /> : null}
      </g>
    );
  };
  return (
    <svg
      viewBox="0 0 1600 1000"
      className={styles.svg}
      preserveAspectRatio="xMidYMid slice"
      {...a11y("Five translucent layers in graphite rails stacked over a graphite base; small sheets enter at the top and the load runs down through every layer.")}
    >
      <StudioDefs id={id} />
      <rect width="1600" height="1000" fill={`url(#${id}-bg)`} />
      <ellipse cx="860" cy="790" rx="430" ry="40" fill="#000" opacity="0.2" filter={`url(#${id}-soft)`} />
      {[4, 3, 2, 1, 0].map((i) => layer(i))}
      {/* load: requests enter at the top and run down through every layer */}
      <path d="M700 150 L760 270 L776 382 L792 494 L808 606 L824 718" style={{ stroke: "var(--art-line, #2f312e)" }} strokeWidth="4" strokeDasharray="10 10" fill="none" />
      <path d="M812 704 l12 26 l14 -24" style={{ stroke: "var(--art-line, #2f312e)" }} strokeWidth="4" fill="none" />
      <Sheet id={id} x={560} y={110} w={110} h={64} />
      <Sheet id={id} x={600} y={70} w={110} h={64} />
      {/* the single vermilion registration point, on the top layer's front corner */}
      <circle cx="420" cy="290" r="20" fill="#c83b20" />
      <circle cx="414" cy="283" r="5" fill="#ec8a6f" opacity="0.7" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Marker key={i} x={1330} y={252 + i * 112} n={i + 1} toX={1190 + i * 16} toY={252 + i * 112} />
      ))}
    </svg>
  );
}
