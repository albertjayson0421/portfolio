# Albert Arguelles — portfolio (v2, “The Control Room”)

Next.js 16 (App Router, TypeScript, CSS variables), every route statically prerendered. v2 follows Codex's design in `../handoff/DESIGN.md`:

- **Home (`/`)** — identity, then *selected work*: a wall of monitors (one per approved product, muted landing-page loops), a program panel for the chosen product, categories (“channels”), a technology finder, and a channel guide on phones. With **zero** approved products the wall is replaced by the honest “Selected work — Detailed product stories are being prepared.” state (today's state; `../handoff/SITES.md` is still blank).
- **`/work`** — the rundown: every product in one table (stacked list on phones, prints cleanly), plus the five systems from the résumé.
- **`/work/[slug]`** — product pages (desktop recording, portrait phone recording, facts, story) and the five résumé-based case studies from v1.
- **`/lab`** — the v1 instrument scroll scene (React Three Fiber + GSAP) and the three interactive reconstructions (invoice validation, evidence-gated search, idempotent inventory ledger) whose logic lives in `src/lib/` and is unit-tested.
- **`/resume`** — the public, print-friendly résumé.

Private source material (`../resume/`, `../Project content source/`) and private notes (`../handoff/CLAIMS.md`, `MEDIA_CHECKLIST.md`, `SITES.md`) stay outside this folder and are never bundled or deployed.

## Requirements

- Node.js 24 and npm 11 (tested with Node 24.22, npm 11.19) — scripts import TypeScript records directly (Node's type stripping)
- Google Chrome (installed) — used by the e2e tests, the recording scripts and the screenshot script
- Windows PowerShell commands below; they also work in bash

## Run it

```powershell
cd C:\Users\a\Albert\portfolio
npm install

# development (hot reload) — http://localhost:3000
npm run dev

# production preview — http://localhost:3000
npm run build
npm run start
```

If port 3000 is taken: `npx next start -p 3001`.

## Add your products (how the wall fills up)

1. Fill in `../handoff/SITES.md` (private): name, live URL, category, what it is for, your role, stack, permission.
2. Transcribe each **approved** product into `src/content/products/records.ts` (typed `ProductRecord`). Only what was supplied — missing fields stay out and are omitted everywhere. `permission: "anonymous"` gives a text-only entry (no domain, link, screen or recording).
3. `npm run build && npm run start`, then in a second terminal `npm run media:products` (or `npm run media:products -- some-slug`). For each public product with a URL it checks the URL answers, records the landing page in Chrome (desktop 1920×1080 tour, 7 s wall loop, posters, portrait phone tour), writes a transcript from the page's own headings, and stores the dated entry in `src/content/products/media.json`. Files go to `public/media/products/<slug>/`.
4. `npm run build` again. The wall, counts, categories, technology finder, rundown and product pages all derive from the records — nothing else to edit.

Rules (from DESIGN.md v2, enforced in `src/content/products/logic.ts` and tested): a product needs a name, your contribution and a permission to appear; a live link needs a URL **and** a passed reachability check; category filters appear from two categories, the technology finder from two products with a listed stack; a product with no stack never matches a technology; counts and “N products · M categories” come only from published records.

`node scripts/capture-products.mjs --url <any page> --slug test --out <folder> --no-manifest` records any page into a scratch folder to check the pipeline without touching the site.

## Check it

```powershell
npm run lint            # ESLint (Next 16 flat config, React hooks v7 rules)
npm run typecheck       # tsc --noEmit
npm test                # Vitest: product rules on fixtures, invoice paths, retrieval gate, inventory ledger, choreography, content rules
npm run build
npm run build:fixtures  # TEST-ONLY builds with sample products: .next-fixture-{ten,few,one,two} + synthetic media
npm run test:e2e        # Playwright in installed Chrome: production on :3100 (PORT=… to change), fixture builds on :3201–3204
npm run verify          # lint + typecheck + unit tests + build
```

**Fixture builds.** `PORTFOLIO_FIXTURE=ten next build` swaps the product source (`portfolio-product-source` alias in `next.config.ts`, `tsconfig.json`, `vitest.config.mts`) for `tests/fixtures/products/ten.ts` and writes to `.next-fixture-ten`, so sample data never enters the production build (a test checks the production HTML for it). Fixture media is a synthetic test pattern (`scripts/make-fixture-media.mjs` → `tests/fixtures/media/`, git-ignored) served to the browser by request interception. `FIXTURES=0 npm run test:e2e` runs the production tests only.

What the e2e suite covers: routes and 404; the exact booking href (also without JavaScript); the zero-product home and `/work`; the wall with one, two, four and ten products (one product featured on its own, two to four filling the row, curated order, channels in the URL, technology intersection with category-scoped counts and a portfolio-wide line labelled as such, no-results reset, Back keeps filters, keyboard selection and announcements, program actions that follow the record, anonymous and missing-media slates, at most four previews decoding, pause, reduced motion, phone channel guide, product pages with the portrait player, rundown and print (link column dropped, each live address on its own line, ≥10 pt), no-JS links); the Lab (scene landing within 2 px, jump link, reverse scroll, reduced motion, WebGL off, dark theme without a flying sheet, demos); case-study media playback and fallback; the v1 design-review regressions; per-page share metadata with the square-safe card (its address carries a hash of the served image); axe audits in both themes; no horizontal overflow at 320–1920 px; and a phone at 200% zoom (180 and 195 CSS px): every page, every disclosure open and the Lab's demos in their worked states without sideways scrolling or words split mid-word, keyboard focus always on screen, and data tables that scroll in their own keyboard-reachable box. Reports go to `playwright-report/`.

## Edit content

| What | Where |
|---|---|
| Booking link (stored once), name, role, email, LinkedIn, pitch, closing question | `src/content/site.ts` |
| Approved products | `src/content/products/records.ts` |
| Product recordings manifest (written by `npm run media:products`) | `src/content/products/media.json` |
| Résumé-based case studies (v1): titles, problem, contribution, result, sections, tools | `src/content/projects.ts` |
| Experience, résumé bullets, education, skills | `src/content/experience.ts` |
| Reconstruction videos (v1 case studies) | `src/content/media.json` |
| Art renditions (from `../handoff/art/*.png`) | `npm run art` → `public/art/` |
| Social card + Apple touch icon | `npm run og` → `public/og/v2-<hash>.jpg` (from Codex's `scripts/assets/social-v2-square-safe.svg`; the name carries a hash of the image, recorded in `src/content/social-card.json`), `src/app/apple-icon.png`; metadata in `src/content/social.ts` |
| Colours, type, spacing (from `../handoff/tokens.json`) | `src/app/globals.css` (`:root` and dark blocks) |

Content rules enforced by `tests/unit/content.test.ts`: every claim must come from the résumé; the 22 reference products named in the private project document may not appear; the four Azumo headline metrics stay on separate projects; the phone number never appears; the booking URL exists exactly once in `src/`.

## Reconstruction videos (Lab case studies)

A résumé case study shows a player only when its `src/content/media.json` entry exists **and** its poster and `full.mp4` are on disk. To re-record the three reconstructions: `npm run build`, `npm run start`, then `npm run media` (or `npm run media -- enterprise-search`). Entries with `"kind": "recording"` are never overwritten.

## Scripts

| Command | What it does |
|---|---|
| `npm run media:products` | Records approved products' live landing pages; updates `src/content/products/media.json` |
| `npm run build:fixtures` | TEST ONLY: fixture builds + synthetic fixture media |
| `npm run media` | Records the Lab reconstructions (Chrome screencast → ffmpeg H.264/VP9), posters, VTT tracks |
| `npm run art` | AVIF/WebP/JPEG renditions + the computed mobile crop from `../handoff/art/` |
| `npm run og` | Renders Codex's square-safe v2 card in the app's Inter (it stops if Inter is not drawn, or if any text leaves the centre 630×630 square), names it by a hash of the image, removes earlier cards, and renders the touch icon |
| `npm run screens` | Review screenshots → `../handoff/screens/` (production on :3000 and the fixture servers on :3201–3204) |
| `node scripts/lab-perf.mjs` | Lab LCP / CLS / INP-proxy / JS weight for `/`, `/lab` and a case study, desktop and throttled mobile |

`ffmpeg-static` downloads its binary in an install script; it is pre-approved in `package.json` → `allowScripts`.

## How the wall works

`src/components/v2/`: `ControlRoom.tsx` (client) holds the filter (read from and written to the query string), the selection and the live region; `Monitor.tsx` is one tile (a "Select …" button for the screen, a separate link for the name); `Program.tsx` shows the selection; `preview-director.ts` plays loops only on visible monitors (≤4 at once on wide desktop, 1 otherwise; staggered 80 ms; paused when the tab is hidden, while a recording plays or after "Pause previews"; never with reduced motion or Save-Data); `take.ts` is the 280 ms decorative take. Without JavaScript every product is still reachable through its link.

## How the scroll scene works (the Lab)

`src/components/scene/` — runs on `/lab` only:

- `SceneController.tsx` decides whether to run: ≥1024×600 px, motion allowed (system **and** the footer "Reduce motion" switch), no data saver, WebGL available, ≥4 GB / ≥4 cores. Otherwise the page stays on the still image and the plain HTML demo. `<html data-scene="pending|live|static">` reflects the decision; `data-scene-reason` says why when static.
- `InstrumentStage.tsx` (lazy chunk after idle) owns a fixed, non-interactive layer *under* the content: a pinned copy of the still and the R3F canvas (`frameloop="never"`). GSAP ScrollTrigger only reads native scroll.
- `choreography.ts` defines every property as a pure function of progress `p` (spread 0–0.30, scan 0.30–0.65, transfer 0.65–0.90, landing 0.90–1). The dark theme skips the transfer (the instrument fades in its plate). Unit-tested.
- `Instrument.tsx` is the procedural model, with its camera solved from the photograph (f = 4,000 px at the 1774 px master, yaw 38.06°, elevation 18.66°) and the landing solved by ray-casting the HTML sheet's corners (tested ≤ 2 px).

QA views: `/lab?scene-debug=model` (model in place of the still) and `/lab?scene-debug=overlay` (model at 50 % over it).

## Deploy (not done — your call)

The site has no server-side secrets, APIs, tracking or database.

- **Vercel**: import the `portfolio/` folder as the project root; framework preset Next.js; set `NEXT_PUBLIC_SITE_URL=https://your-domain` (canonical URLs, sitemap, robots, JSON-LD, the résumé's printed portfolio line). Build command `npm run build`.
- **Any Node host**: `npm ci && npm run build && npm run start` behind a reverse proxy. Keep `public/media` and `public/art` cacheable.
- Before going live: set `NEXT_PUBLIC_SITE_URL`, run `npm run verify` and `npm run test:e2e`, and re-check `/sitemap.xml`.

Nothing has been pushed or published.
