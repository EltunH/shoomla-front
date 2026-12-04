// Gate NT round 1 (checker): real backend http://localhost:5180, ONE sahib@shoomla.az login, in-app navigation only
// (history push, no reload), 1280 then 390 in the same session, no writes (no POST / PATCH / DELETE is clicked).
// Per touched page: path, the role banner (none expected for the Sahib), first lines, overflow; contract / Zod
// warnings and failed /v1 answers over the whole run. /alerts mount reads (NT-4). Sortlar «İmport» opened and closed.
// Usage: timeout 280 node scripts/parity/gates/nt/r1-real.mjs > scripts/parity/gates/nt/out/r1-real.txt
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5180';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const reqs = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/')) reqs.push({ id: r, line: `${r.method()} ${u.pathname}${decodeURIComponent(u.search)}` }); });
  page.on('requestfailed', (r) => { const hit = reqs.find((x) => x.id === r); if (hit) hit.failed = r.failure()?.errorText; });
  page.on('response', (r) => { const hit = reqs.find((x) => x.id === r.request()); if (hit) hit.status = r.status(); });
  const warnings = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') warnings.push(m.text().split('\n')[0].slice(0, 200)); });

  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
  const go = async (to) => {
    await page.evaluate((path) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); }, to);
    await page.waitForLoadState('networkidle');
    await wait(page, 1200);
  };
  const state = () => page.evaluate(() => ({
    path: location.pathname,
    roBanner: [...document.querySelectorAll('main *')].some((e) => e.children.length === 0 && (e.innerText || '').trim().startsWith('Bu modulda rolunuz yalnız baxışdır')),
    lines: (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 3),
    docW: document.documentElement.scrollWidth,
  }));

  await step('R /alerts reads', async () => {
    reqs.length = 0;
    await go('/alerts');
    await wait(page, 1500);
    show('R /alerts mount', reqs.filter((r) => r.line.includes('/alerts')).map((r) => `${r.line} -> ${r.status ?? '-'}${r.failed ? ` FAILED ${r.failed}` : ''}`));
  });
  const pages = ['/orchards', '/plantings', '/field-work', '/materials', '/finance', '/agronomy', '/irrigation', '/registry/customers', '/registry/products', '/registry/varieties', '/registry/config'];
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await wait(page, 500);
    for (const path of pages) await step(`R ${w} ${path}`, async () => { await go(path); show(`R ${w} ${path}`, await state()); });
    await step(`R ${w} kvartal detail`, async () => {
      await go('/orchards');
      const first = page.locator('main a[href^="/orchards/"]').first();
      if (!(await first.count())) { show(`R ${w} kvartal detail`, 'no kvartal link'); return; }
      await first.click(); await page.waitForLoadState('networkidle'); await wait(page, 1200);
      show(`R ${w} kvartal detail`, await state());
    });
    await step(`R ${w} Sortlar import open/close`, async () => {
      await go('/registry/varieties');
      const btn = page.getByRole('button', { name: 'İmport', exact: true });
      if (!(await btn.count())) { show(`R ${w} import button`, 'none'); return; }
      await btn.click(); await wait(page, 800);
      show(`R ${w} import dialog`, (await page.getByRole('dialog').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6));
      await page.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click(); await wait(page, 500);
      show(`R ${w} import closed`, !(await page.getByRole('dialog').count()));
    });
  }
  show('R writes sent', reqs.filter((r) => !r.line.startsWith('GET')).map((r) => `${r.line} -> ${r.status ?? '-'}`));
  show('R failed /v1 answers (>=400)', [...new Set(reqs.filter((r) => (r.status ?? 0) >= 400).map((r) => `${r.line.split('?')[0]} -> ${r.status}`))]);
  show('R contract / zod warnings', warnings.filter((w) => /contract|zod|schema/i.test(w)));
  show('R console errors / warnings (first 10)', warnings.slice(0, 10));
} finally {
  await browser.close();
}
