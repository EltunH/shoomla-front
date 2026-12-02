// Gate BG6 checker C: request edges of the finance export drawer as sahib@ (FC3 E-14, E-15, B-13, B-14; BW8j9 J9-4,
// J9-14, J9-15) and «Bütün bağlar» (E-13, B-7, B-8). MSW answers inside the service worker, which page.route does not
// see, so the page's own fetch is wrapped: `window.__ex = { match, mode: 'delay' | 'fail500' | 'fail404' | 'abort', ms }`.
// Usage: node scripts/parity/gates/bg6/C/C-app-edges.mjs [width] > <scratch>/C-app-edges-<width>.txt
import { flush, open, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { brief, distinct, download, drawer, exportBtn, hint, openExport, step, typeSel, width } from './c-lib.mjs';

const browser = await launch();
const wrap = (p) =>
  p.evaluate(() => {
    if (window.__exWrapped) return;
    window.__exWrapped = true;
    window.__exCalls = [];
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const path = new URL(url, location.href);
      const rule = window.__ex;
      if (/\/v1\/exports/.test(path.pathname)) window.__exCalls.push(`${path.pathname}${path.search}`);
      if (rule && path.pathname === rule.match) {
        if (rule.mode === 'delay') await new Promise((r) => setTimeout(r, rule.ms ?? 2500));
        if (rule.mode === 'abort') throw new TypeError('Failed to fetch');
        if (rule.mode === 'fail500')
          return new Response(JSON.stringify({ success: false, error: { code: 'INTERNAL', message: 'boom' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        if (rule.mode === 'fail404')
          return new Response(JSON.stringify({ success: false, error: { code: 'NOT_FOUND', message: 'nope' } }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      }
      return orig(input, init);
    };
  });
const rule = (p, r) => p.evaluate((r) => { window.__ex = r; window.__exCalls = []; }, r);
const calls = (p) => p.evaluate(() => window.__exCalls.slice());
const toastNow = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const btnState = (p) =>
  exportBtn(p).evaluate((b) => ({
    disabled: b.disabled,
    ariaBusy: b.getAttribute('aria-busy'),
    spinner: !!b.querySelector('svg.animate-spin, [class*="animate-spin"], [role="status"]'),
    text: b.innerText.trim(),
  }));
const clearToasts = async (p) => { for (let i = 0; i < 40 && (await toastNow(p)).length; i += 1) await wait(p, 200); };

try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  await wrap(p);
  await step('J9-15 double click', async () => {
    await openExport(p);
    await rule(p, { match: '/v1/exports', mode: 'delay', ms: 2500 });
    await exportBtn(p).dblclick();
    await wait(p, 250);
    show('E-15 in flight button', await btnState(p));
    show('E-15 in flight Ləğv et disabled', await drawer(p).getByRole('button', { name: 'Ləğv et', exact: true }).isDisabled());
    await p.keyboard.press('Escape');
    if (width >= 768) await p.mouse.click(60, 450);
    await wait(p, 200);
    show('E-15 in flight drawer stays after Escape / outside click', await drawer(p).isVisible());
    await wait(p, 3200);
    show('E-15 file calls after a double click', (await calls(p)).filter((c) => c.startsWith('/v1/exports?')));
    show('E-15 toasts', await toastNow(p));
    show('E-15 drawer after', await drawer(p).isVisible());
    await rule(p, null);
    await clearToasts(p);
  });
  for (const mode of ['fail500', 'fail404', 'abort']) {
    await step(`J9-14 ${mode}`, async () => {
      if (!(await drawer(p).isVisible())) await openExport(p);
      await rule(p, { match: '/v1/exports', mode });
      await exportBtn(p).click();
      await wait(p, 900);
      show(`E-14 file ${mode}`, { toasts: await toastNow(p), drawer: await drawer(p).isVisible(), button: await btnState(p), hint: await hint(p) });
      await rule(p, null);
      await clearToasts(p);
    });
  }
  await step('E-14 preview fail', async () => {
    if (await drawer(p).isVisible()) await drawer(p).getByRole('button', { name: 'Ləğv et', exact: true }).click();
    await rule(p, { match: '/v1/exports/preview', mode: 'fail500' });
    await openExport(p);
    await wait(p, 600);
    show('J9-4 preview 500', { hint: await hint(p), button: await btnState(p), drawerText: (await drawer(p).innerText()).replace(/\n+/g, ' | ').slice(-260) });
    const f = await download(p, `edges${width}-previewfail`);
    show('J9-4 preview 500 then file', { name: f.name, rows: f.rows, toasts: f.toasts, drawerOpen: f.drawerOpen });
    await rule(p, null);
    await clearToasts(p);
  });
  await step('E-16 preview slow', async () => {
    await rule(p, { match: '/v1/exports/preview', mode: 'delay', ms: 2000 });
    await openExport(p);
    await wait(p, 300);
    show('G-7 counting', { hint: await hint(p), button: await btnState(p) });
    await wait(p, 2200);
    show('G-7 counted', { hint: await hint(p), button: await btnState(p) });
    await rule(p, null);
    await drawer(p).getByRole('button', { name: 'Ləğv et', exact: true }).click();
    await wait(p, 300);
  });
  await step('E-13 Bütün bağlar', async () => {
    await pickFarm(p, 'Bütün bağlar');
    for (const v of ['fin', 'maya', 'mayaiz']) {
      await openExport(p);
      await typeSel(p).selectOption(v);
      await wait(p, 900);
      const h = await hint(p);
      const f = await download(p, `edges${width}-all`);
      show(`E-13 all ${v}`, { hint: h, ...brief(f), first: f.first });
      if (f.parsed) show(`E-13 all ${v} Bağ`, distinct(f, 'Bağ'));
      await clearToasts(p);
    }
    show('E-13 calls', await calls(p));
  });
  flush('app', log);
} finally {
  await browser.close();
}
