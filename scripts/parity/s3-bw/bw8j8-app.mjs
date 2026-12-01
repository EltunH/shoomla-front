// Group BW8j sub-slice BW8j8 (docs/inventory/drafts/bw8j-finance-exports.md J8-1 .. J8-17): the Ziyan journal on the
// backend contract. The rows are `GET /v1/finance/damage-journal` every page (+ the pending search `q`, BR-66), the chips
// `GET /v1/finance/damage-journal/summary`; a record by hand `POST /v1/finance/damage-entries`, a store material
// `POST /v1/stock-disposals`, a × `POST /v1/finance/damage-entries/{id}/cancel {farmId, reason}`; the value written later
// (PUT …/write-offs/{id}/value, BR-66) and the form figures (…/write-offs/preview, BR-08) stay pending. Measured on
// http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: the journal, a chip, the search and a date, three
// records (Məhsul with a kvartal, a quantity and a unit; Texnika; a store Material), a value on a tree loss, the × of the
// new record; then the readers of the same data (Anbar, Əkmələr, Maya, the Ziyan CSV drawer, the dashboard), a reload,
// «Bütün bağlar» and the Baxış. After every step it prints the Ziyan reads (path, query keys), the writes (body keys),
// the undeclared keys, the /v1 answers >= 400, the console errors, the toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8j8-app.mjs [width] > scripts/parity/s3-bw/out/bw8j8-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  console.log(`-- ${tag}`);
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    // The record form keeps itself on Escape (gate G-10): its own «İmtina» closes it.
    await page
      .getByRole('button', { name: 'İmtina' })
      .last()
      .click({ timeout: 2000 })
      .catch(() => {});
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
  await wait(p, 2200);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

/** openapi query and body keys (the pending `q` of the journal is listed apart). */
const READ_KEYS = [
  [/^\/v1\/finance\/damage-journal$/, ['page', 'limit', 'farmId', 'from', 'to', 'category']],
  [/^\/v1\/finance\/damage-journal\/summary$/, ['farmId', 'from', 'to']],
];
const PENDING_READ_KEYS = [[/^\/v1\/finance\/damage-journal$/, ['q']]];
const WRITE_KEYS = [
  [
    /^\/v1\/finance\/damage-entries$/,
    ['clientUuid', 'farmId', 'businessDate', 'category', 'description', 'parcelId', 'machineId', 'quantityMilli', 'unitId', 'value', 'reason'],
  ],
  [/^\/v1\/finance\/damage-entries\/[^/]+\/cancel$/, ['farmId', 'reason']],
  [/^\/v1\/stock-disposals$/, ['clientUuid', 'farmId', 'materialId', 'quantityMilli', 'businessDate', 'reason', 'valueOverride']],
];
const WATCHED = /^\/v1\/(finance\/(damage-|write-offs)|stock-disposals|exports)/;
function watch(p) {
  const log = { bad: [], reads: [], writes: [], undeclared: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    const path = url.pathname;
    if (!WATCHED.test(path)) return;
    const keys = [...url.searchParams.keys()].toSorted();
    if (r.method() === 'GET') {
      log.reads.push(`${path}?${keys.join('&')} farmId=${url.searchParams.get('farmId')}`);
      const declared = READ_KEYS.find(([re]) => re.test(path))?.[1];
      const pending = PENDING_READ_KEYS.find(([re]) => re.test(path))?.[1] ?? [];
      if (declared)
        for (const key of keys)
          if (!declared.includes(key) && !pending.includes(key)) log.undeclared.push(`${key} on ${path}`);
      return;
    }
    let body = {};
    try {
      body = JSON.parse(r.postData() ?? '{}');
    } catch {}
    log.writes.push(`${r.method()} ${path}${url.search} ${JSON.stringify(body)}`);
    const declared = WRITE_KEYS.find(([re]) => re.test(path))?.[1];
    if (declared) {
      for (const key of Object.keys(body)) if (!declared.includes(key)) log.undeclared.push(`${key} on ${path}`);
      if (url.search) log.undeclared.push(`query ${url.search} on ${path}`);
    }
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 160);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = async (log, tag) => {
  show(`${tag} reads`, [...new Set(log.reads)]);
  show(`${tag} writes`, log.writes);
  show(`${tag} undeclared`, [...new Set(log.undeclared)]);
  show(`${tag} bad`, log.bad);
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} overflow`, await overflow(page));
  for (const key of ['reads', 'writes', 'undeclared', 'bad']) log[key].length = 0;
};
const text = async (locator, max = 400) => clean(await locator.innerText()).slice(0, max);
/** A SearchSelect: type, then the first option that matches. */
const choose = async (scope, label, query, option) => {
  const box = scope.getByRole('combobox', { name: label });
  await box.click();
  await box.fill(query);
  await wait(page, 400);
  await page.getByRole('option', { name: option }).first().click();
};
const journalText = async (max = 1400) => text(page.locator('main'), max);
const openForm = async () => {
  await page.getByRole('button', { name: 'Yeni', exact: true }).click();
  await wait(page, 1200);
  return page.getByRole('dialog', { name: 'Ziyan qeydi' });
};

page = await openApp(browser, '/finance?tab=write-offs', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await wait(page, 3500);

await step('Ziyan journal', async () => {
  show('journal', await journalText(1600));
  await flush(log, 'journal');
});
await step('chip, search, date', async () => {
  await page.getByRole('button', { name: /^Ağac itkisi/ }).first().click();
  await wait(page, 1200);
  show('chip on', await journalText(700));
  await page.getByRole('button', { name: /^Ağac itkisi/ }).first().click();
  await page.getByRole('textbox', { name: /^axtar/ }).fill('quru');
  await wait(page, 1500);
  show('search', await journalText(700));
  await page.getByRole('textbox', { name: /^axtar/ }).fill('');
  await page.getByLabel('Başlanğıc tarix').fill('2026-07-01');
  await wait(page, 1500);
  show('from', await journalText(500));
  await page.getByRole('button', { name: 'Təmizlə' }).click();
  await wait(page, 1500);
  await flush(log, 'filters');
});
await step('record: Məhsul with a kvartal, 2 ədəd, 15 ₼', async () => {
  const form = await openForm();
  await choose(form, /^Kvartal/, 'Şaftalı', /^Şaftalı bağı · 1-ci/);
  await form.getByRole('textbox', { name: /^Nə zərər gördü/ }).fill('BW8j8 yeşik əzildi');
  await form.getByRole('textbox', { name: /^Miqdar/ }).fill('2');
  await wait(page, 300);
  show('unit error', await text(form, 2000).then((t) => t.includes('vahidini seçin')));
  await form.getByRole('combobox', { name: /^Vahid/ }).selectOption({ index: 1 });
  await form.getByRole('textbox', { name: /^Dəyər/ }).fill('15');
  await form.getByRole('textbox', { name: /^Səbəb/ }).fill('dolu');
  await wait(page, 1200);
  show('form', await text(form, 1500));
  await form.getByRole('button', { name: 'Qeyd et' }).click();
  await wait(page, 2500);
  await flush(log, 'Məhsul');
});
await step('record: Texnika', async () => {
  const form = await openForm();
  await form.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MACHINERY');
  await wait(page, 600);
  await form.getByRole('combobox', { name: /^Texnika/ }).selectOption({ index: 1 });
  await form.getByRole('textbox', { name: /^Dəyər/ }).fill('1200');
  await form.getByRole('textbox', { name: /^Səbəb/ }).fill('şin partladı');
  await wait(page, 800);
  await form.getByRole('button', { name: 'Qeyd et' }).click();
  await wait(page, 2500);
  await flush(log, 'Texnika');
  show('journal after two records', await journalText(1400));
});
await step('record: Material from the store, 1 unit', async () => {
  const form = await openForm();
  await form.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
  await wait(page, 1200);
  const material = form.getByRole('combobox', { name: /^Material/ });
  await material.click();
  await wait(page, 600);
  await page.getByRole('option', { name: / — anbarda / }).first().click();
  await form.getByRole('textbox', { name: /^Miqdar/ }).fill('1');
  await form.getByRole('textbox', { name: /^Səbəb/ }).fill('yağış islatdı');
  await wait(page, 1800);
  show('material form', await text(form, 1500));
  await form.getByRole('button', { name: 'Qeyd et' }).click();
  await wait(page, 2500);
  await flush(log, 'Material');
  show('journal after writes', await journalText(1600));
});
await step('a value on a tree loss (pending BR-66)', async () => {
  const row = page.getByRole('button', { name: /cərgə .* — ətraflı$/ }).first().locator('xpath=..');
  await row.getByRole('button', { name: '₼ dəyər' }).click();
  await wait(page, 800);
  const dialog = page.getByRole('dialog', { name: 'İtkinin ₼ dəyəri' });
  await dialog.getByRole('textbox').fill('45');
  await dialog.getByRole('button', { name: 'Saxla' }).click();
  await wait(page, 2000);
  await flush(log, 'value');
});
await step('× on the new record by hand', async () => {
  show('× count', await page.getByRole('button', { name: /— sil$/ }).count());
  await page.getByRole('button', { name: /^BW8j8 yeşik əzildi.* — sil$/ }).first().click();
  await wait(page, 800);
  const dialog = page.getByRole('dialog', { name: 'Silinsin?' });
  show('confirm disabled before reason', await dialog.getByRole('button', { name: 'Sil' }).isDisabled());
  await dialog.getByRole('textbox', { name: 'Silmə səbəbi' }).fill('səhv yazılıb');
  await dialog.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 2000);
  await flush(log, 'cancel');
  show('journal after cancel', await journalText(900));
});
await step('the detail of a tree loss', async () => {
  await page.getByRole('button', { name: /cərgə .* — ətraflı$/ }).first().click();
  await wait(page, 800);
  show('detail', await text(page.getByRole('dialog').first(), 700));
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await flush(log, 'detail');
});
await step('readers: the Ziyan CSV drawer', async () => {
  await page.getByRole('button', { name: 'CSV' }).click();
  await wait(page, 1500);
  show('drawer', await text(page.getByRole('dialog').first(), 600));
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await flush(log, 'CSV drawer');
});
await step('readers: Anbar (disposals)', async () => {
  await go(page, '/materials');
  await wait(page, 1000);
  show('materials', await text(page.locator('main'), 900));
  await flush(log, 'Anbar');
});
await step('readers: Əkmələr (tree losses)', async () => {
  await go(page, '/plantings');
  await wait(page, 800);
  await flush(log, 'Əkmələr');
});
await step('readers: Maya and Gəlir (the Ziyan line)', async () => {
  await go(page, '/finance?tab=cost-price');
  await wait(page, 800);
  await flush(log, 'Maya');
  await go(page, '/finance?tab=income');
  await wait(page, 800);
  await flush(log, 'Gəlir');
});
await step('readers: dashboard', async () => {
  await go(page, '/');
  await flush(log, 'dashboard');
});
await step('reload Ziyan', async () => {
  await page.goto(page.url().replace(/\/[^/]*$/, '/finance?tab=write-offs'));
  await page.waitForLoadState('networkidle');
  await wait(page, 2500);
  show('after reload', await journalText(900));
  await flush(log, 'reload');
});
await step('Bütün bağlar', async () => {
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(page, 3500);
  show('all farms', await journalText(900));
  show('× under all farms', await page.getByRole('button', { name: /— sil$/ }).count());
  await flush(log, 'Bütün bağlar');
});
await step('Baxış', async () => {
  await page.context().close();
  page = await openApp(browser, '/finance?tab=write-offs', width, 900, 'baxis@shoomla.az');
  const viewer = watch(page);
  await wait(page, 3500);
  show('viewer', await journalText(900));
  show('viewer × / ₼ dəyər', [
    await page.getByRole('button', { name: /— sil$/ }).count(),
    await page.getByRole('button', { name: '₼ dəyər' }).count(),
  ]);
  await flush(viewer, 'Baxış');
});
await browser.close();
