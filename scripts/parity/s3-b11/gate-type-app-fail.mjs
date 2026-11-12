// Gate S3 B11e2a (round 1), app: request edges of the type form: a slow save with a double click (busy button, one
// POST), a failed save (error toast, the form stays, the button comes back), a failed preview, Enter in a field, the
// focus on open, a short phone viewport (sticky footer), the edit of «Köhnə səbət» with an opening stock and a new unit.
// Usage: node scripts/parity/s3-b11/gate-type-app-fail.mjs [width] [height]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = Number(process.argv[3] ?? 900);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toaster] > div')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()));
const dlg = (p) => p.getByRole('dialog').last();
const saveBtn = (p) => dlg(p).getByRole('button', { name: 'Yadda saxla' });
const btnState = (p) => p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].at(-1); if (!d) return 'closed'; return [...d.querySelectorAll('button')].filter((b) => /İmtina|Yadda saxla/.test(b.innerText) || b.getAttribute('aria-busy')).map((b) => `${b.innerText.trim()} dis ${b.disabled} busy ${b.getAttribute('aria-busy')} svg ${b.querySelectorAll('svg').length}`); });
const name = (p) => dlg(p).locator('input[placeholder="məs. Bim (böyük yeşik)"]');
try {
  const p = await openApp(browser, '/materials', width, height);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  // MSW answers inside the service worker, so page.route never sees it: wrap fetch instead (window.__mode).
  await p.evaluate(() => {
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init && init.method) || (typeof input === 'string' ? 'GET' : input.method);
      const mode = window.__mode || '';
      if (/\/tara\/types$/.test(url.split('?')[0]) && method === 'POST') {
        if (mode === 'slow') await new Promise((r) => setTimeout(r, 1500));
        if (mode === 'fail') return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'boom' } }), { status: 500, headers: { 'content-type': 'application/json' } });
      }
      if (mode === 'failPreview' && url.includes('/tara/types/preview')) return new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'down' } }), { status: 503, headers: { 'content-type': 'application/json' } });
      return real(input, init);
    };
  });
  const mode = (m) => p.evaluate((m) => (window.__mode = m), m);
  const posts = [];
  p.on('request', (r) => { if (/\/tara\/types(\/|$|\?)/.test(r.url()) && !/preview/.test(r.url()) && r.method() !== 'GET') posts.push(r.method()); });

  // focus on open, before and after the preview answer
  await p.getByRole('button', { name: 'Tara növü', exact: true }).click();
  await wait(p, 50);
  show('F0 focus at open', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.innerText?.slice(0, 20) || document.activeElement?.placeholder}`));
  await wait(p, 800);
  show('F1 focus after preview', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.innerText?.slice(0, 20) || document.activeElement?.placeholder}`));
  await p.keyboard.press('Tab');
  show('F2 after Tab', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.innerText?.slice(0, 20) || document.activeElement?.placeholder}`));

  // short viewport: the footer stays in view while the body scrolls
  await name(p).fill('Anker qutusu');
  await wait(p, 900);
  show('V0 viewport', `${width}x${height}`);
  show('V1 card / footer', await p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].at(-1); const r = d.getBoundingClientRect(); const b = [...d.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Yadda saxla').getBoundingClientRect(); return { card: [Math.round(r.y), Math.round(r.height)], save: [Math.round(b.y), Math.round(b.bottom)], inner: innerHeight }; }));

  // Enter in the name field of a valid draft: does it save?
  await name(p).fill('Gate enter');
  await wait(p, 900);
  await name(p).press('Enter');
  await wait(p, 700);
  show('K0 Enter in name', [await btnState(p), posts.length, await toasts(p)]);

  // slow save + double click
  await mode('slow');
  await saveBtn(p).dblclick();
  await wait(p, 300);
  show('D0 during slow save', await btnState(p));
  await wait(p, 1800);
  show('D1 after', [await btnState(p), posts.filter((m) => m === 'POST').length, await toasts(p)]);
  await mode('');

  // failed save
  await wait(p, 4000);
  await p.getByRole('button', { name: 'Tara növü', exact: true }).click();
  await wait(p, 900);
  await name(p).fill('Gate fail');
  await wait(p, 900);
  await mode('fail');
  await saveBtn(p).click();
  await wait(p, 900);
  show('X0 failed save', [await btnState(p), await toasts(p), await name(p).inputValue().catch(() => null)]);
  await mode('');
  await dlg(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p, 4000);

  // failed preview
  await mode('failPreview');
  await p.getByRole('button', { name: 'Tara növü', exact: true }).click();
  await wait(p, 1500);
  // The empty draft is cached (staleTime 30 s): type a new name so the read really goes out and fails.
  await name(p).fill('Gate pv');
  await wait(p, 2500);
  show('X1a failed preview 2.5 s', [await btnState(p), await dlg(p).innerText().then((t) => t.split('\n').filter(Boolean).slice(0, 4))]);
  await wait(p, 9000);
  show('X1 failed preview 11.5 s', [await dlg(p).innerText().then((t) => t.split('\n').filter(Boolean).slice(0, 6)), await btnState(p)]);
  await mode('');
  const retry = dlg(p).getByRole('button', { name: /Yenidən/ });
  if (await retry.count()) { await retry.click(); await wait(p, 1200); show('X2 after retry', await dlg(p).locator('input').count()); }
  await dlg(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p, 600);

  // edit «Köhnə səbət»: opening stock 4 without a price, then 3 ₼, save → the type has a receipt, the field goes
  await p.getByRole('button', { name: 'Redaktə · Köhnə səbət' }).click();
  await wait(p, 900);
  await dlg(p).locator('input[placeholder="bu bağda indi neçə var"]').fill('4');
  await wait(p, 300);
  show('E0 init 4 no price', [await btnState(p), await dlg(p).locator('p').allInnerTexts().then((a) => a.filter((t) => /qiymət yazın/.test(t)))]);
  await dlg(p).locator('input[placeholder="istəyə bağlı"]').first().fill('3');
  await dlg(p).locator('select').selectOption('__new');
  await dlg(p).locator('input[placeholder="yeni vahid adı"]').fill('qutu');
  await wait(p, 300);
  await saveBtn(p).click();
  await wait(p, 1200);
  show('E1 saved', [await btnState(p), await toasts(p), await p.evaluate(() => [...document.querySelectorAll('main section li')].map((e) => e.innerText.replace(/\n+/g, ' · ')).filter((t) => /Köhnə/.test(t)))]);
  await wait(p, 4000);
  await p.getByRole('button', { name: 'Redaktə · Köhnə səbət' }).click();
  await wait(p, 900);
  show('E2 reopen', [await dlg(p).locator('input[placeholder="bu bağda indi neçə var"]').count(), await dlg(p).locator('select').evaluate((s) => `${s.value}: ${[...s.options].map((o) => o.text).join(' / ')}`)]);
} finally {
  await browser.close();
}
