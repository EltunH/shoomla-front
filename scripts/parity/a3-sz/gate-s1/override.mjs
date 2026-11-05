// Gate A3-SZ S1 (app only): rewrite the close-checks answer through the running MSW worker (page.route cannot see
// service-worker answers). Cases: fail = 500; qepik = non-whole figures; noharvest = no harvest with a non-whole cost.
// Usage: node scripts/parity/a3-sz/gate-s1/override.mjs [fail|qepik|noharvest]
import { brief, chromium, open, openClose, read, show } from './lib.mjs';

const mode = process.argv[2] ?? 'qepik';
const browser = await chromium.launch();
try {
  const p = await open(browser, 'app', 1280);
  await p.evaluate(async (mode) => {
    const src = await (await fetch('/src/mocks/handlers/plantings.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse } = await import(mswUrl);
    // The app's own worker module (main.tsx imports it with Vite's ?t= stamp).
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    const base = new URL('/v1/', location.origin);
    worker.use(
      http.get('*/seasons/:id/close-checks', async ({ request }) => {
        if (mode === 'fail') return HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 });
        // Ask the real mock handler with a marker: this override returns nothing for it, so the next handler answers.
        if (request.headers.get('x-gate')) return undefined;
        const res = await fetch(request.url, { headers: { ...Object.fromEntries(request.headers), 'x-gate': '1' } });
        const j = await res.json();
        if (mode === 'qepik') {
          j.data.harvest.noHarvestCostQepik = 216_840;
          j.data.carry = { costQepik: 41_551 };
        } else {
          j.data.harvest = { ok: false, harvestGram: 0, noHarvestCostQepik: 0, seasonCostQepik: 123_456 };
        }
        return HttpResponse.json(j);
      }),
    );
    void base;
  }, mode);
  await openClose(p);
  await p.waitForTimeout(1200);
  const d = await read(p);
  if (mode === 'fail') {
    show('fail: dialog body', (await p.locator('[role="dialog"]').innerText()).split('\n').slice(0, 5));
    show('fail: alert style', await p.locator('[role="dialog"] [role="alert"]').evaluate((e) => { const c = getComputedStyle(e); return `${c.fontSize} ${c.color}`; }).catch(() => null));
    show('fail: reason shown', Boolean(d.reason), 'save', (await brief(p)).save);
    await p.locator('textarea').last().fill('abc');
    await p.waitForTimeout(300);
    show('fail: reason abc', (await brief(p)).save);
  } else {
    show(mode, d.rows.map((r) => r.text).filter((t) => /₼/.test(t)));
  }
} finally {
  await browser.close();
}
