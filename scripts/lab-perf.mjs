#!/usr/bin/env node
/**
 * Lab performance check (not field data): LCP, CLS, an INP proxy from the
 * Event Timing API on real clicks, and transferred JS. Runs a desktop profile
 * (no throttling) and a mobile profile (4× CPU slowdown, ~1.6 Mbps / 150 ms).
 *
 *   npm run build && npm run start   (in another terminal)
 *   node scripts/lab-perf.mjs        (BASE_URL defaults to http://localhost:3000)
 */
import { chromium } from "@playwright/test";
import { waitForServer } from "./lib/wait-for-server.mjs";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
await waitForServer(`${BASE}/`);

const PROFILES = [
  { name: "desktop 1440 (unthrottled)", viewport: { width: 1440, height: 900 }, cpu: 1, net: null, mobile: false },
  {
    name: "mobile 390 (4× CPU, 1.6 Mbps, 150 ms RTT)",
    viewport: { width: 390, height: 844 },
    cpu: 4,
    net: { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
    mobile: true,
  },
];

const OBSERVERS = `
  window.__perf = { lcp: 0, lcpEl: '', cls: 0, events: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__perf.lcp = e.startTime; window.__perf.lcpEl = (e.element && (e.element.tagName + (e.element.className ? '.' + String(e.element.className).slice(0, 30) : ''))) || e.url || ''; } }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__perf.events.push({ name: e.name, d: e.duration, id: e.interactionId }); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
`;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
for (const prof of PROFILES) {
  for (const path of ["/", "/lab", "/work/document-processing"]) {
    const context = await browser.newContext({ viewport: prof.viewport, isMobile: prof.mobile, hasTouch: prof.mobile });
    await context.addInitScript(OBSERVERS);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    if (prof.net) await cdp.send("Network.emulateNetworkConditions", prof.net);
    if (prof.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: prof.cpu });

    let jsBytes = 0;
    const sizes = new Map();
    cdp.on("Network.responseReceived", (e) => {
      if (e.type === "Script") sizes.set(e.requestId, 0);
    });
    cdp.on("Network.loadingFinished", (e) => {
      if (sizes.has(e.requestId)) jsBytes += e.encodedDataLength;
    });

    const t0 = Date.now();
    await page.goto(`${BASE}${path}`, { waitUntil: "load" });
    const loadMs = Date.now() - t0;
    await page.waitForTimeout(prof.cpu > 1 ? 6000 : 3500); // let LCP settle and idle work (3D chunk) load
    const jsAfterIdle = jsBytes;

    // Interactions. Home: theme switch and a résumé-work link focus (the page's
    // only controls in the zero-product state). Lab / case study: run the
    // invoice demo (the heaviest UI work on the site).
    if (path === "/") {
      const sw = page.getByRole("switch", { name: "Dark theme" }).first();
      if (await sw.isVisible()) {
        await sw.click();
        await sw.click();
      }
      await page.getByTestId("resume-work").scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
    } else {
      const demo = page.locator(path === "/lab" ? "#demo" : "#try");
      await demo.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await demo.getByRole("radio", { name: "₱4,950" }).check();
      await demo.locator('[data-action="run"]').click();
      await demo.locator('[data-action="engineering"]').click();
      await demo.locator('[data-action="reset"]').click();
    }
    await page.waitForTimeout(800);

    const perf = await page.evaluate(() => {
      const p = window.__perf;
      const byId = new Map();
      for (const e of p.events) byId.set(e.id, Math.max(byId.get(e.id) ?? 0, e.d));
      const durations = [...byId.values()];
      return { lcp: p.lcp, lcpEl: p.lcpEl, cls: p.cls, inp: durations.length ? Math.max(...durations) : 0, n: durations.length };
    });
    results.push({
      profile: prof.name,
      path,
      "LCP ms": Math.round(perf.lcp),
      "LCP element": perf.lcpEl.slice(0, 40),
      CLS: Number(perf.cls.toFixed(4)),
      "INP proxy ms": Math.round(perf.inp),
      interactions: perf.n,
      "JS KB (after idle)": Math.round(jsAfterIdle / 1024),
      "load ms": loadMs,
    });
    await context.close();
  }
}
await browser.close();
console.table(results);
console.log("Lab measurements on this machine; not field (CrUX/RUM) data.");
