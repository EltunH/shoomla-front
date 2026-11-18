// Group RC pre-gate: does the shared dev server reload the app page on its own (Vite full reload resets the MSW data)?
// Logs every main-frame navigation and Vite client console line for `seconds`, with the time.
// Usage: node scripts/parity/s3-rc/rcx-reload-probe.mjs [seconds=60]
import { chromium, openApp } from '../proto.mjs';

const seconds = Number(process.argv[2] ?? 60);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/registry/losses', 1280, 900);
  const t0 = Date.now();
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s nav ${f.url()}`); });
  p.on('console', (m) => { if (/vite|hmr|reload/i.test(m.text())) console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s console ${m.text()}`); });
  await p.waitForTimeout(seconds * 1000);
  console.log('done');
} finally {
  await browser.close();
}
