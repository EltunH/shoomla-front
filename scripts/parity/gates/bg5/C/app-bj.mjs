// Gate BG5 round 1, checker C: the app Tara readers (B11e K-1 .. K-6, S-1 .. S-3; BW8h5 H5-1 .. H5-17) on
// http://localhost:5173 (MSW mock). Sahib, Quba Bağı: the inter-farm block and its «Qaytar» (prefill, Escape, double
// click, journal «Qaytarma»), the balance (sum, places, filter, search edges, place detail), «harada nə qədər», the
// journal (counter, kinds, search q, spaces, reversed dates, paging past 100 rows by a widened answer, detail and its
// 404), failed reads (transfers 500 / 404, journal 500, summary 404), then «Say balansı köhnə qaldı» after a tara
// purchase with money is voided in Sərmayə and «Sayıma keç».
// Usage: node scripts/parity/gates/bg5/C/app-bj.mjs [width] > <scratchpad>/app-bj-<width>.txt
import { box, dialog, flush, go, open, overflow, pickFarm, show, toastAfter, toasts, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { err, failInit, release, setFail } from './fail.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, page, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
  }
};
const clean = (t) => t.replace(/\s+/g, ' ').trim();
const sectionOf = (page, title) => page.locator('section', { has: page.getByRole('heading', { name: title }) });

const browser = await launch();
try {
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: failInit });
  await pickFarm(page, 'Quba Bağı').catch(() => page.keyboard.press('Escape'));
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1800);
  const transfer = () => sectionOf(page, 'Bağlararası köçürmə');
  const balance = () => sectionOf(page, 'Balans — kimdə nə var');
  const journal = () => sectionOf(page, 'Qəbz jurnalı');
  const counter = async () => clean(await journal().getByText(/ qəbz$/).innerText());
  const jrows = async () => (await journal().locator('tbody tr').allInnerTexts()).map(clean);
  const form = () => page.getByRole('dialog', { name: 'Tara qəbzi' });

  await step('K-1 .. K-5 block', page, async () => {
    show('K-1 box', await box(transfer()));
    show('K-1 text', (await transfer().innerText()).split('\n').filter(Boolean));
    show('K-5 rows', await transfer().getByRole('listitem').evaluateAll((li) => li.map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${e.innerText.replace(/\s+/g, ' ')}`; })));
    const q = transfer().getByRole('button', { name: 'Qaytar' });
    if (await q.count()) show('K-3 Qaytar', await q.first().evaluate((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${c.backgroundColor} ${c.color} ${c.borderColor} ${c.fontSize}/${c.fontWeight}`; }));
    show('overflow', await overflow(page));
    show('reads', [...new Set(log.reqs.filter((r) => /tara/.test(r)))]);
    flush('block', log);
  });
  await step('K-3 / K-6 Qaytar prefill and save', page, async () => {
    const row = transfer().getByRole('listitem').filter({ hasText: 'Bim' });
    await row.getByRole('button', { name: 'Qaytar' }).click();
    await form().getByTestId('tara-balance').waitFor();
    await wait(page, 1200);
    show('K-3 form', { box: await box(form()), values: await form().locator('input,select,[role=combobox]').evaluateAll((e) => e.map((x) => `${x.getAttribute('aria-label') ?? x.name ?? ''}=${x.value ?? x.innerText}`)), text: (await form().innerText()).split('\n').filter(Boolean).slice(0, 30) });
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 450);
    await wait(page, 300);
    show('K-3 open after Escape + outside', await form().count());
    log.writes.length = 0;
    await form().getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
    show('K-6 toasts', await toastAfter(page));
    await wait(page, 1500);
    show('K-6 writes', log.writes.filter((w) => /tara/.test(w)));
    log.writes.length = 0;
    show('K-6 journal first', (await jrows()).slice(0, 2));
    show('K-6 block after', (await transfer().count()) ? (await transfer().innerText()).split('\n').filter(Boolean) : 'gone');
    flush('qaytar', log);
  });
  await step('H5-1 .. H5-4 balance', page, async () => {
    show('H5-2 sum', clean(await balance().getByText(/^Bizdə /).innerText()));
    show('H5-1 places', (await balance().getByRole('listitem').allInnerTexts()).map(clean));
    const search = balance().getByRole('textbox', { name: 'yer axtar…' });
    for (const s of ['bakı', 'BAKI', '   ', 'zzz', '']) {
      await search.fill(s);
      await wait(page, 500);
      show(`H5 search «${s}»`, (await balance().innerText()).split('\n').filter((t) => /Bakı|Fermer|Quba|Aaf|uyğun/.test(t)).slice(0, 6));
    }
    await balance().getByRole('combobox', { name: 'Növ — hamısı' }).selectOption({ label: 'Plastik yeşik' });
    await wait(page, 400);
    show('H5 filter Plastik yeşik', { sum: clean(await balance().getByText(/^Bizdə /).innerText()), places: (await balance().getByRole('listitem').allInnerTexts()).map(clean) });
    await balance().getByRole('combobox', { name: 'Növ — hamısı' }).selectOption('');
    await balance().getByRole('button', { name: /^Bakı Marketləri ASC/ }).click();
    await wait(page, 900);
    show('H5 Bakı detail', { box: await box(dialog(page)), text: (await dialog(page).innerText()).split('\n').filter(Boolean) });
    await page.keyboard.press('Escape');
    await wait(page, 200);
    show('H5 detail open after Escape', await dialog(page).count());
    await dialog(page).getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 300);
    const types = sectionOf(page, /^Tara növləri/);
    await types.getByRole('button', { name: 'Plastik yeşik', exact: true }).click();
    await wait(page, 900);
    show('H5-6 harada', { box: await box(dialog(page)), text: (await dialog(page).innerText()).split('\n').filter(Boolean) });
    await dialog(page).getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 300);
    flush('balance', log);
  });
  await step('H5-9 .. H5-13 journal', page, async () => {
    show('H5-12 counter', await counter());
    show('H5-9 kind options', await journal().getByRole('combobox', { name: 'Növ — hamısı' }).locator('option').allInnerTexts());
    const s = journal().getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' });
    for (const q of ['Bakı', '  ', 'zzz', 'TA-01', 'qaytarma']) {
      log.reqs.length = 0;
      await s.fill(q);
      await wait(page, 1200);
      show(`H5-13 search «${q}»`, { counter: await counter(), rows: (await jrows()).length, empty: (await journal().locator('p').allInnerTexts()).map(clean).filter((t) => /uyğun|yoxdur|serverdə/.test(t)), reqs: log.reqs.filter((r) => r.includes('/tara-moves')).slice(-2) });
    }
    await journal().getByRole('button', { name: 'Filtri təmizlə' }).click();
    await wait(page, 600);
    await journal().getByLabel('Tarixdən').fill('2026-09-01');
    await journal().getByLabel('Tarixədək').fill('2026-08-01');
    await wait(page, 1000);
    show('H5-10 reversed range', { counter: await counter(), rows: (await jrows()).length });
    await journal().getByRole('button', { name: 'Filtri təmizlə' }).click();
    await wait(page, 800);
    flush('journal', log);
  });
  await step('H5-11 paging past 100 (widened answer)', page, async () => {
    await setFail(page, [{ method: 'GET', path: '^/v1/tara-moves[?](?!.*farmId=all)', widen: 130 }]);
    // a filter change re-reads through the route
    await journal().getByRole('combobox', { name: 'Növ — hamısı' }).selectOption('gonder');
    await wait(page, 1200);
    log.reqs.length = 0;
    for (let i = 1; i <= 4; i += 1) {
      const more = journal().getByRole('button', { name: /^Daha çox göstər/ });
      if (!(await more.count())) { show(`H5-11 click ${i}`, 'no button'); break; }
      const label = clean(await more.innerText());
      await more.click();
      await wait(page, 1200);
      show(`H5-11 click ${i}`, { label, counter: await counter(), rows: (await jrows()).length });
    }
    show('H5-11 more after', await journal().getByRole('button', { name: /^Daha çox göstər/ }).count());
    show('H5-11 reqs', log.reqs.filter((r) => r.includes('/tara-moves')));
    show('H5-11 widened reads', await page.evaluate(() => window.__widened ?? []));
    await release(page);
    await journal().getByRole('button', { name: 'Filtri təmizlə' }).click();
    await wait(page, 1000);
    show('H5-11 after clear', { counter: await counter(), rows: (await jrows()).length });
    flush('paging', log);
  });
  await step('H5-14 detail and 404', page, async () => {
    await journal().locator('tbody tr', { hasText: 'TA-011' }).click();
    await wait(page, 900);
    show('H5-14 TA-011', { box: await box(dialog(page)), text: (await dialog(page).innerText()).split('\n').filter(Boolean) });
    await dialog(page).getByRole('button', { name: 'Bağla' }).click();
    await setFail(page, [{ method: 'GET', path: '^/v1/tara/receipts/', status: 404, body: err('NOT_FOUND') }]);
    await journal().locator('tbody tr', { hasText: 'TA-004' }).click();
    await wait(page, 900);
    show('H5-14 TA-004 on 404', (await dialog(page).innerText()).split('\n').filter(Boolean));
    await dialog(page).getByRole('button', { name: 'Bağla' }).click();
    await release(page);
    flush('detail', log);
  });
  await step('S-1 .. S-3 stale card', page, async () => {
    await page.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    await form().getByTestId('tara-balance').waitFor();
    await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
    await wait(page, 600);
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('2');
    await wait(page, 700);
    for (const [label, option] of [[/^Tapşırıq verən/, 'Elşən Quliyev'], [/^Ödəyən/, 'Rauf Hüseynov']]) {
      await form().getByRole('combobox', { name: label }).click();
      await form().getByRole('option', { name: option, exact: true }).click();
      await wait(page, 600);
    }
    await form().getByRole('button', { name: 'Qəbzi yaz' }).click();
    const t = await toastAfter(page);
    show('S purchase toasts', t);
    await wait(page, 1500);
    await go(page, '/finance?tab=capex');
    await wait(page, 1500);
    const row = page.locator('tr').filter({ hasText: /Tara alışı/ }).first();
    show('S capex row', clean(await row.innerText()));
    await row.getByRole('button', { name: /ləğv et$/ }).click();
    await wait(page, 600);
    await dialog(page).getByRole('textbox').fill('test ləğv');
    await dialog(page).getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 1500);
    show('S-1 toasts', await toasts(page));
    show('S-2 card', { box: await box(dialog(page)), text: (await dialog(page).innerText()).split('\n').filter(Boolean), buttons: await dialog(page).getByRole('button').allInnerTexts() });
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 450);
    await wait(page, 300);
    show('S-2 open after Escape + outside', await dialog(page).count());
    await dialog(page).getByRole('button', { name: 'Sayıma keç' }).click();
    await wait(page, 2500);
    show('S-3 after', { url: new URL(page.url()).pathname, dialog: (await dialog(page).count()) ? (await dialog(page).innerText()).split('\n').slice(0, 3) : null });
    flush('stale', log);
  });
  await page.context().close();

  // failed reads, fresh page each
  for (const [tag, path, status] of [
    ['transfers 500', '^/v1/tara/transfers', 500],
    ['transfers 404', '^/v1/tara/transfers', 404],
    ['summary 404', '^/v1/tara/summary', 404],
    ['moves 500', '^/v1/tara-moves[?](?!.*farmId=all)', 500],
    ['balances 500', '^/v1/tara/balances', 500],
  ]) {
    const s = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: failInit });
    await step(tag, s.page, async () => {
      await setFail(s.page, [{ method: 'GET', path, status, body: err(status === 404 ? 'NOT_FOUND' : 'INTERNAL') }]);
      await s.page.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(s.page, 9000);
      show(`${tag} headings`, await s.page.locator('main h2').allInnerTexts());
      show(`${tag} alerts`, (await s.page.locator('main [role=alert]').allInnerTexts()).map(clean));
      show(`${tag} balance sum`, (await sectionOf(s.page, 'Balans — kimdə nə var').count()) ? clean(await sectionOf(s.page, 'Balans — kimdə nə var').getByText(/^Bizdə /).innerText().catch(() => 'none')) : 'no block');
    });
    await s.context.close();
  }
} finally {
  await browser.close();
}
