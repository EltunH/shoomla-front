// Group BW8h sub-slice BW8h5 (docs/inventory/drafts/bw8h-materials-tara.md H5-1 .. H5-17): the tara balance, «harada
// nə qədər», the inter-farm block and the receipt journal on the backend contract (`GET /v1/tara/balances`, `GET
// /v1/tara-moves`; summary, transfers and the receipt detail on pending routes, BR-55). Measured on
// http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: the inter-farm rows, the balance places and
// sums, the type filter, a place detail, «harada nə qədər» of a type and of a type at zero, the journal (cells, counter,
// kind / type / date filters, the search with `q`, «Filtri təmizlə», a receipt detail); a «Göndərmə» receipt written
// through the form and the readers after it (journal, balance, «harada»), a reload; the finance «Yeni gəlir» tara lines
// and the registry party delete (the held tara); Şamaxı, «Bütün bağlar» (owning farms, the journal's second page); the
// Operator, the Viewer and the Mühasib. After every step it prints the watched calls (method, path, query), the /v1
// answers >= 400, the console errors, the texts and overflow.
// Usage: node scripts/parity/s3-bw/bw8h5-app.mjs [width] > scripts/parity/s3-bw/out/bw8h5-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

const WATCHED = /^\/v1\/(tara|tara-moves|tara-types|parties)(\/|$)/;
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    const query = [...url.searchParams.entries()]
      .map(([key, value]) => (['page', 'limit'].includes(key) ? `${key}=${value}` : `${key}=${value}`))
      .join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) body = ` body {${Object.keys(json).toSorted().join(',')}}`;
    } catch {}
    log.calls.push(`${r.method()} ${url.pathname} ?${query}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 300);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = (log, tag) => {
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
};
const openAs = async (email, path = '/materials') => {
  page = await openApp(browser, path, width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith(path)) await go(page, path);
  return log;
};
const openTaraTab = async () => {
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1800);
};
const section = (title) => page.locator('section', { has: page.getByRole('heading', { name: title }) });
const transferBlock = () => section('Bağlararası köçürmə');
const balanceBlock = () => section('Balans — kimdə nə var');
const journalBlock = () => section('Qəbz jurnalı');
const items = async (locator) => (await locator.getByRole('listitem').allInnerTexts()).map(clean);
const journalRows = async () =>
  (await journalBlock().locator('tbody tr').allInnerTexts()).map(clean);
const counter = async () => clean(await journalBlock().getByText(/ qəbz$/).innerText());
const readers = async (tag) => {
  show(`${tag} transfers`, (await transferBlock().count()) ? await items(transferBlock()) : 'none');
  show(`${tag} balance sum`, (await balanceBlock().count()) ? clean(await balanceBlock().getByText(/^Bizdə /).innerText()) : 'none');
  show(`${tag} balance places`, (await balanceBlock().count()) ? await items(balanceBlock()) : 'none');
  show(`${tag} journal counter`, await counter());
  show(`${tag} journal first rows`, (await journalRows()).slice(0, 4));
  show(`${tag} overflow`, await overflow(page));
};
const dialogText = async () => {
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await wait(page, 800);
  return { title: clean(await dialog.getByRole('heading').first().innerText()), rows: await items(dialog) };
};
const closeDialog = async () => {
  await page.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  await wait(page, 300);
};

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
await openTaraTab();
await step('H5-1 .. H5-7 Quba readers', async () => {
  await readers('Quba');
  flush(log, 'Quba open');
});
await step('H5-1 type filter and place detail', async () => {
  await balanceBlock().getByRole('combobox', { name: 'Növ — hamısı' }).selectOption({ label: 'Plastik yeşik' });
  await wait(page, 300);
  show('filter Plastik yeşik places', await items(balanceBlock()));
  await balanceBlock().getByRole('combobox', { name: 'Növ — hamısı' }).selectOption('');
  await balanceBlock().getByRole('button', { name: /^Bakı Marketləri ASC/ }).click();
  show('Bakı detail', await dialogText());
  show('Bakı detail overflow', await overflow(page));
  await closeDialog();
  await balanceBlock().getByRole('button', { name: /^Quba Bağı/ }).click();
  show('Quba store detail', await dialogText());
  await closeDialog();
  flush(log, 'H5-1 detail');
});
await step('H5-6 «harada nə qədər»', async () => {
  const types = section(/^Tara növləri/);
  await types.getByRole('button', { name: /^Plastik yeşik/ }).first().click();
  const places = await dialogText();
  show('Plastik yeşik places', { ...places, sum: clean(await page.getByRole('dialog').getByText(/^cəmi /).innerText()) });
  await closeDialog();
  await types.getByRole('button', { name: /^Köhnə səbət/ }).first().click();
  const zero = await dialogText();
  show('Köhnə səbət places', { ...zero, sum: clean(await page.getByRole('dialog').getByText(/^cəmi /).innerText()) });
  await closeDialog();
  flush(log, 'H5-6');
});
await step('H5-10 .. H5-13 journal filters and search', async () => {
  const box = journalBlock();
  await box.getByRole('combobox', { name: 'Növ — hamısı' }).selectOption('gonder');
  await wait(page, 900);
  show('kind Göndərmə', { counter: await counter(), rows: await journalRows() });
  await box.getByRole('combobox', { name: 'Tara — hamısı' }).selectOption({ label: 'Plastik yeşik' });
  await box.getByLabel('Tarixdən').fill('2026-08-01');
  await box.getByLabel('Tarixədək').fill('2026-08-31');
  await wait(page, 900);
  show('kind + type + dates', { counter: await counter(), rows: await journalRows() });
  await box.getByRole('button', { name: 'Filtri təmizlə' }).click();
  await wait(page, 600);
  await box.getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' }).fill('Bakı');
  await wait(page, 1000);
  show('search Bakı', { counter: await counter(), rows: await journalRows() });
  await box.getByRole('button', { name: 'Filtri təmizlə' }).click();
  await wait(page, 600);
  await box.getByRole('combobox', { name: 'Növ — hamısı' }).selectOption('ilkin');
  await wait(page, 800);
  show('kind İlkin qalıq', { counter: await counter(), empty: clean(await box.locator('p').last().innerText()) });
  await box.getByRole('button', { name: 'Filtri təmizlə' }).click();
  await wait(page, 600);
  show('journal overflow', await overflow(page));
  flush(log, 'H5-10..13');
});
await step('H5-14 receipt detail', async () => {
  await journalBlock().locator('tbody tr', { hasText: 'TA-011' }).click();
  show('TA-011 detail', await dialogText());
  await closeDialog();
  await journalBlock().locator('tbody tr', { hasText: 'TA-004' }).click();
  show('TA-004 detail', await dialogText());
  show('detail overflow', await overflow(page));
  await closeDialog();
  flush(log, 'H5-14');
});
await step('write: «Göndərmə» 2 Plastik yeşik to Bakı, then the readers', async () => {
  await page.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  const form = page.getByRole('dialog', { name: 'Tara qəbzi' });
  await form.waitFor();
  await form.getByTestId('tara-balance').waitFor();
  await form.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('gonder');
  await form.getByRole('combobox', { name: /^Tara növü/ }).selectOption('tt-f1-box');
  await form.getByRole('spinbutton', { name: /^Say/ }).fill('2');
  await form.getByRole('combobox', { name: /^Hara\b/ }).click();
  await form.getByRole('option', { name: 'Bakı Marketləri ASC' }).click();
  await wait(page, 1200);
  await form.getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(page, 2000);
  show('write toasts', await toasts(page));
  await readers('after write');
  flush(log, 'write');
});
await step('reload: the readers again', async () => {
  await page.reload();
  await wait(page, 2500);
  await openTaraTab();
  await readers('after reload');
  flush(log, 'reload');
});
await step('reader: finance «Yeni gəlir» tara lines', async () => {
  await go(page, '/finance');
  await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await wait(page, 1200);
  await page.getByRole('switch', { name: /^Yüklə qayıdan tara getdi/ }).click();
  await wait(page, 2000);
  show('income tara type options', (await page.getByRole('combobox', { name: 'Tara növü' }).first().locator('option').allInnerTexts()).map(clean));
  show('income overflow', await overflow(page));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  flush(log, 'finance income');
});
await step('reader: «Reyestr › Tənzimləmələr» warning days 200 → the balance amber follows', async () => {
  await go(page, '/registry/config');
  await wait(page, 1500);
  const field = page.getByRole('textbox', { name: 'Kənar tara xəbərdarlığı (gün)' });
  await field.fill('200');
  await page.getByRole('button', { name: 'Yadda saxla: Kənar tara xəbərdarlığı (gün)' }).click();
  await wait(page, 1500);
  show('settings toasts', await toasts(page));
  await go(page, '/materials');
  await openTaraTab();
  const bakı = balanceBlock().getByRole('button', { name: /^Bakı Marketləri ASC/ });
  show('Bakı amber after 200 days', /bg-warning-faint/.test((await bakı.getAttribute('class')) ?? ''));
  flush(log, 'registry warning days');
});
await step('Şamaxı', async () => {
  await go(page, '/materials');
  await pickFarm(page, 'Şamaxı Bağı');
  await openTaraTab();
  await readers('Şamaxı');
  flush(log, 'Şamaxı');
});
await step('H5-5 / H5-11 «Bütün bağlar»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  await wait(page, 1000);
  await readers('all farms');
  await journalBlock().getByRole('button', { name: /Daha çox göstər/ }).click();
  await wait(page, 1200);
  show('all farms after more', { counter: await counter(), rows: (await journalRows()).length });
  flush(log, 'all farms');
});
await page.context().close();

for (const email of ['operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
  await step(`H5-17 ${email}`, async () => {
    log = await openAs(email);
    await openTaraTab();
    await readers(email);
    show(`${email} receipt button`, await page.getByRole('button', { name: 'Yeni tara qəbzi' }).count());
    await journalBlock().locator('tbody tr', { hasText: 'TA-004' }).click();
    show(`${email} TA-004 detail`, await dialogText());
    await closeDialog();
    flush(log, email);
    await page.context().close();
  });
}
await browser.close();
