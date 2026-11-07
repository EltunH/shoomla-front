// Gate A3-PR V (app): what changes after a void of the Fuji 150 loss on f1k1 — KPIs, the history line, the loss badge,
// the Ziyan journal, the land screen; then the failure paths (404 / 409 / 500 / slow) with a routed response.
// Usage: node scripts/parity/a3-pr/gate-v/after.mjs [width]
import { chromium } from '@playwright/test';
import { openSide, measure, toasts, setVal, show, TRASH } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const text = (p) => p.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ') ?? '');
try {
  const { p, entry } = await openSide(browser, 'app', width);
  const before = await text(p);
  show('A0 history before', (before.match(/Fuji.{0,200}/) ?? [''])[0]);
  show('A0 kpis before', before.slice(0, 400));
  await entry(0).click();
  await p.waitForTimeout(400);
  await setVal(p.locator('input[placeholder^="məs. say səhv"]'), 'say səhv yazılıb');
  await p.getByRole('button', { name: /^Ləğv et$/ }).click();
  await p.waitForTimeout(1500);
  show('A1 toasts', await toasts(p));
  const after = await text(p);
  show('A1 history after', (after.match(/Fuji.{0,200}/) ?? [''])[0]);
  show('A1 kpis after', after.slice(0, 400));
  show('A1 trash count', await p.locator(`button[title="${TRASH}"]`).count());
  // Panel tabs other than history: the planting row badge.
  const nav = (url) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, url);
  await nav('/plantings?parcel=f1k1');
  await p.waitForTimeout(1500);
  show('A2 panel', ((await text(p)).match(/Fuji.{0,160}/g) ?? []).slice(0, 3));
  await nav('/finance?tab=write-offs');
  await p.waitForTimeout(1500);
  const dmg = await text(p);
  show('A3 Ziyan (write-offs) Fuji rows', /Fuji/.test(dmg) ? (dmg.match(/.{0,80}Fuji.{0,120}/g) ?? []).slice(0, 4) : dmg.slice(0, 300));

  // Failure paths on a fresh page.
  for (const [tag, status, delay] of [['404', 404, 0], ['409', 409, 0], ['500', 500, 0], ['slow', 204, 2500]]) {
    const { p: q, entry: e2 } = await openSide(browser, 'app', width);
    // MSW answers in the service worker, so the override sits on window.fetch (as gate-r/r2-loading.mjs).
    await q.evaluate(([status, delay]) => {
      const real = window.fetch;
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method)).toUpperCase();
        if (!/\/losses\/[^/]+$/.test(url.split('?')[0]) || method !== 'DELETE') return real(input, init);
        if (delay) await new Promise((r) => setTimeout(r, delay));
        if (status === 204) return real(input, init);
        const code = status === 404 ? 'NOT_FOUND' : status === 409 ? 'STALE_UPDATE' : 'INTERNAL';
        return new Response(JSON.stringify({ error: { code, message: 'x', requestId: 'g' } }), { status, headers: { 'content-type': 'application/json' } });
      };
    }, [status, delay]);
    await e2(0).click();
    await q.waitForTimeout(400);
    await setVal(q.locator('input[placeholder^="məs. say səhv"]'), 'say səhv yazılıb');
    const submit = q.getByRole('button', { name: /^Ləğv et$/ });
    await submit.click();
    await q.waitForTimeout(400);
    const mid = await measure(q);
    show(`F ${tag} 400ms`, { open: Boolean(mid), buttons: mid?.buttons.map((b) => b.split(' bg ')[0] + ' ' + b.split(' bg ')[1]?.split(' fg')[0]), busy: await submit.getAttribute('aria-busy').catch(() => null), toasts: await toasts(q) });
    if (delay) {
      await submit.click();
      await q.waitForTimeout(delay + 800);
    } else await q.waitForTimeout(800);
    show(`F ${tag} end`, { open: Boolean(await measure(q)), toasts: await toasts(q), trash: await q.locator(`button[title="${TRASH}"]`).count() });
    await q.context().close();
  }
} finally {
  await browser.close();
}
