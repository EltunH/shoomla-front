// Gate S3 B11c (round 1), app: slow and failing reads of GET /tara/receipts and GET /tara/receipts/{id}, a farm switch
// while the list is slow, a double click on «Daha çox göstər», and the roles / yeni@ view of the journal.
// Usage: node scripts/parity/s3-b11/gate-journal-app-net.mjs [net|roles]
import { chromium, openApp } from '../proto.mjs';

const mode = process.argv[2] ?? 'net';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const SECTION = 'section:has(h2:text-is("Qəbz jurnalı"))';
const state = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Qəbz jurnalı');
    if (!s) return 'no journal';
    const rows = [...s.querySelectorAll('tbody tr')];
    const more = [...s.querySelectorAll('button')].find((b) => /^Daha çox göstər/.test(b.innerText));
    return {
      cnt: [...s.querySelectorAll('span')].find((x) => / qəbz$/.test(x.innerText))?.innerText ?? null,
      n: rows.length,
      ids: rows.map((e) => e.children[0].innerText).slice(0, 6),
      route: rows.slice(0, 3).map((e) => e.children[5]?.innerText),
      dep: rows.map((e) => e.children[6]?.innerText).filter((x) => x && x !== '—'),
      more: more ? `${more.innerText} disabled=${more.disabled} busy=${more.getAttribute('aria-busy')}` : null,
      skeleton: s.querySelectorAll('[class*="animate-pulse"]').length,
      alert: [...s.querySelectorAll('[role="alert"]')].map((a) => a.innerText.replace(/\n+/g, ' | ')),
      busy: s.getAttribute('aria-busy'),
    };
  });
/** Override one MSW handler in the page (the technique of gate-types-readfail.mjs). */
const override = (p, path, how) =>
  p.evaluate(async ([path, how]) => {
    const src = await (await fetch('/src/mocks/handlers/tara.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse, delay } = await import(mswUrl);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    window.__gateCalls = window.__gateCalls ?? {};
    worker.use(http.get(path, async ({ request }) => {
      window.__gateCalls[path] = (window.__gateCalls[path] ?? 0) + 1;
      if (how === 'fail') return HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate' } }, { status: 500 });
      await delay(how === 'slow' ? 3000 : 0);
      return undefined;
    }));
  }, [path, how]);
const reset = (p) => p.evaluate(async () => {
  const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
  const { worker } = await import(new URL(url).pathname + new URL(url).search);
  worker.resetHandlers();
});
async function setFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
}
const dialog = (p) => p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].at(-1); return d ? { text: d.innerText.split('\n').filter(Boolean).slice(0, 16), skeleton: d.querySelectorAll('[class*="animate-pulse"]').length, alert: [...d.querySelectorAll('[role="alert"]')].map((a) => a.innerText.replace(/\n+/g, ' | ')), buttons: [...d.querySelectorAll('button')].map((b) => b.innerText.trim()) } : null; });

try {
  if (mode === 'net') {
    const p = await openApp(browser, '/materials', 1280, 900);
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.locator(`${SECTION} tbody tr`).first().waitFor();
    // Slow list: a farm switch keeps the old farm's rows?
    await override(p, '*/tara/receipts', 'slow');
    await setFarm(p, 'Şamaxı Bağı');
    await p.waitForTimeout(700);
    show('N1 slow list, 0.7 s after switching to Şamaxı', await state(p));
    const row = p.locator(`${SECTION} tbody tr`).first();
    if (await row.count()) {
      const id = await row.locator('td').first().innerText();
      show('N1b first row while loading', id);
    }
    await p.waitForTimeout(3200);
    show('N2 after the answer', await state(p));
    // Slow search typing.
    await p.locator(SECTION).getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' }).fill('zzz');
    await p.waitForTimeout(700);
    show('N3 slow search «zzz» 0.7 s', await state(p));
    await p.waitForTimeout(3000);
    show('N4 after', await state(p));
    await p.locator(SECTION).getByRole('button', { name: 'Filtri təmizlə' }).click();
    await p.waitForTimeout(3500);
    await reset(p);
    // Failing list.
    await override(p, '*/tara/receipts', 'fail');
    await setFarm(p, 'Bütün bağlar');
    await p.waitForTimeout(6000);
    show('N5 failing list («Bütün bağlar»)', await state(p));
    show('N5b filters still usable', await p.locator(`${SECTION} input, ${SECTION} select`).evaluateAll((es) => es.map((e) => e.disabled)));
    await reset(p);
    const retry = p.locator(SECTION).getByRole('button', { name: /Yenidən|Təkrar/ });
    if (await retry.count()) { await retry.first().click(); await p.waitForTimeout(1200); show('N6 after retry', await state(p)); }
    // Double click on «Daha çox göstər» with a slow answer.
    await p.locator(`${SECTION} tbody tr`).first().waitFor();
    await override(p, '*/tara/receipts', 'slow');
    await p.evaluate(() => { window.__gateCalls = {}; });
    await p.locator(SECTION).getByRole('button', { name: /^Daha çox göstər/ }).dblclick();
    await p.waitForTimeout(300);
    show('N7 dblclick more, 0.3 s', await state(p));
    await p.waitForTimeout(4000);
    show('N8 after', { ...(await state(p)), calls: await p.evaluate(() => window.__gateCalls) });
    await reset(p);
    // Detail: slow, then failing.
    await override(p, '*/tara/receipts/:id', 'slow');
    await p.locator(`${SECTION} tbody tr`).first().click();
    await p.waitForTimeout(500);
    show('N9 slow detail 0.5 s', await dialog(p));
    await p.waitForTimeout(3000);
    show('N10 slow detail after', (await dialog(p))?.text);
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
    await reset(p);
    await override(p, '*/tara/receipts/:id', 'fail');
    await p.locator(`${SECTION} tbody tr`).nth(1).click();
    await p.waitForTimeout(6000);
    show('N11 failing detail', await dialog(p));
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
    await p.waitForTimeout(300);
    show('N12 closed', await dialog(p));
    await reset(p);
  } else {
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'yeni@shoomla.az']) {
      const p = await openApp(browser, '/materials', 1280, 900, email);
      await p.waitForTimeout(800);
      const tab = p.getByRole('button', { name: 'Tara', exact: true });
      if (!(await tab.count())) { show(`R ${email}`, { url: p.url(), text: (await p.locator('main').innerText().catch(() => '')).slice(0, 120) }); await p.context().close(); continue; }
      await tab.click();
      await p.waitForTimeout(1500);
      show(`R ${email}`, await state(p));
      const r = p.locator(`${SECTION} tbody tr`, { hasText: 'TA-004' });
      const any = (await r.count()) ? r.first() : p.locator(`${SECTION} tbody tr`).first();
      if (await any.count()) {
        await any.click();
        await p.getByRole('dialog').getByText('Nə vaxt').waitFor();
        show(`R ${email} detail`, (await dialog(p))?.text);
        await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
