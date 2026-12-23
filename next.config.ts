import type { NextConfig } from "next";

/**
 * Fully static portfolio. Every route is prerendered at build time.
 * Cache Components / Partial Prefetching are intentionally off: the site has
 * no request-time data, and the classic static model keeps the WebGL scene
 * and scroll choreography lifecycle predictable (routes unmount on navigation).
 */
/**
 * Test-only fixture builds (handoff/DESIGN.md v2: "test zero, one, fewer than
 * ten and ten approved sample records in a test-only fixture; no sample labels
 * ship"). `PORTFOLIO_FIXTURE=ten next build` swaps the product source for
 * tests/fixtures/products/ten.ts and writes to .next-fixture-ten, so a normal
 * build never sees, bundles or overwrites fixture data.
 */
const FIXTURE = process.env.PORTFOLIO_FIXTURE;
if (FIXTURE && !/^[a-z0-9-]+$/.test(FIXTURE)) throw new Error(`Bad PORTFOLIO_FIXTURE: ${FIXTURE}`);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  distDir: FIXTURE ? `.next-fixture-${FIXTURE}` : ".next",
  turbopack: {
    resolveAlias: {
      "portfolio-product-source": FIXTURE ? `./tests/fixtures/products/${FIXTURE}.ts` : "./src/content/products/source.ts",
    },
  },
  async headers() {
    return [
      {
        source: "/media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
      {
        source: "/art/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
