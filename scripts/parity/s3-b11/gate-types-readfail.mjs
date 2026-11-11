// Gate S3 B11a (round 1), app: failed reads of the Tara tab (GET /tara/summary, GET /tara/types) and a slow one.
// Usage: node scripts/parity/s3-b11/gate-types-readfail.mjs [email] [summary|types|slow]
import { chromium, openApp } from '../proto.mjs';

const email = process.argv[2] ?? 'yeni@shoomla.az';
const which = process.argv[3] ?? 'summary';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', 1280, 900, email);
await p.waitForTimeout(1500);
await p.evaluate(async (which) => {
  const src = await (await fetch('/src/mocks/handlers/tara.ts')).text();
  const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
  const { http, HttpResponse, delay } = await import(mswUrl);
  const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
  const { worker } = await import(new URL(url).pathname + new URL(url).search);
  const path = which === 'types' ? '*/tara/types' : '*/tara/summary';
  worker.use(http.get(path, async () => {
    if (which === 'slow') { await delay(4000); return undefined; }
    return HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate' } }, { status: 500 });
  }));
}, which);
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.waitForTimeout(which === 'slow' ? 800 : 6000);
show(`R1 ${which}`, await p.evaluate(() => {
  const m = document.querySelector('main');
  return { lines: m.innerText.split('\n').filter(Boolean).slice(6, 20), alert: [...m.querySelectorAll('[role="alert"]')].map((a) => a.innerText), skeleton: m.querySelectorAll('[class*="animate-pulse"]').length };
}));
await browser.close();
