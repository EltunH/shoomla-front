// Group BW8j sub-slice BW8j3 (docs/inventory/drafts/bw8j-finance-exports.md J3-1 .. J3-20): the record lists and the
// record detail on the backend contract (`GET /v1/finance/events` pages of 100 with `farmId, kind, payment, status,
// categoryId, from, to` + the pending `group`, `state`, `q`, `channel`, `sort`, `order` (owner Q558 b, Q559 b, BR-63);
// `GET /v1/finance/events/{id}?farmId`; the pending `GET /v1/finance/other-income` (Q560 a, BR-65), `/finance/summary`,
// `/finance/capex-summary` (BR-62); the pickers' `GET /v1/fin-categories?type&active=true`; the names joined by id from
// `/fin-categories`, `/parties`, `/employees`, `/users/cash-persons`, `/varieties`). Measured on http://localhost:5173
// (dev server: npx vite). The Sahib on Quba Bağı: Məsrəf (groups, state chips, search, category, dates, «Daha 25»,
// a record detail, the expense drawer's picker, a row's «Ödə»), Sərmayə, Gəlir (sales, channel, sort, other income, a sale
// detail), a nisyə detail from Alacaq, the other readers (dashboard, plantings season panel), «Bütün bağlar», a reload;
// then the Menecer and the Baxış. After every step it prints the watched calls (method, path, query keys and the pending
// keys' values), the /v1 answers >= 400, the console errors, the toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8j3-app.mjs [width] > scripts/parity/s3-bw/out/bw8j3-app-<width>.txt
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
  await wait(p, 1800);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1800);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

/** The openapi query keys of `GET /v1/finance/events` and the pending ones (BR-63). */
const DECLARED = new Set(['farmId', 'kind', 'payment', 'status', 'categoryId', 'from', 'to', 'page', 'limit']);
const PENDING = new Set(['group', 'state', 'q', 'channel', 'sort', 'order']);
const WATCHED =
  /^\/v1\/(finance\/(events|other-income|summary|capex-summary|maya)|fin-categories|parties|employees|users\/cash-persons|varieties|dashboard)(\/|$)/;
function watch(p) {
  const log = { bad: [], calls: [], undeclared: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    const keys = [...url.searchParams.keys()].toSorted();
    let line = `${r.method()} ${url.pathname.replace(/\/(?=[a-z-]*\d)[0-9a-z-]{4,}$/i, '/:id')} ?${keys.join(',')}`;
    if (url.pathname === '/v1/finance/events') {
      for (const key of ['kind', 'group', 'state', 'payment', 'status', 'page', 'q', 'channel', 'sort', 'order'])
        if (url.searchParams.has(key)) line += ` ${key}=${url.searchParams.get(key)}`;
      for (const key of keys)
        if (!DECLARED.has(key) && !PENDING.has(key)) log.undeclared.push(`${key} on ${url.search}`);
    }
    if (url.searchParams.get('farmId') === 'all') line += ' farmId=all';
    if (url.pathname === '/v1/fin-categories' && url.searchParams.has('type'))
      line += ` type=${url.searchParams.get('type')} active=${url.searchParams.get('active')}`;
    log.calls.push(line);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 200);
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
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} undeclared`, log.undeclared);
  show(`${tag} bad`, log.bad);
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} overflow`, await overflow(page));
  log.calls.length = 0;
  log.bad.length = 0;
  log.undeclared.length = 0;
};
const openAs = async (email, path = '/finance?tab=opex') => {
  page = await openApp(browser, path, width, 900, email);
  const log = watch(page);
  await wait(page, 1800);
  if (!new URL(page.url()).pathname.startsWith(path.split('?')[0])) await go(page, path);
  return log;
};
const sectionOf = (heading) =>
  page.locator('section', { has: page.getByRole('heading', { name: new RegExp(`^${heading}`) }) }).first();
const rowsOf = async (section, max = 3) =>
  (await section.locator('tbody tr').allInnerTexts()).slice(0, max).map((row) => clean(row).slice(0, 220));
const dialogText = async () => clean(await page.getByRole('dialog').first().innerText()).slice(0, 700);
const close = async () => {
  await page.keyboard.press('Escape');
  await wait(page, 500);
};

// --- The Sahib on Quba Bağı: Məsrəf.
let log = await openAs('sahib@shoomla.az');
await step('J3-1 Məsrəf groups', async () => {
  await page.reload();
  await wait(page, 2500);
  await page.getByRole('heading', { name: 'Bütün məsrəflər' }).waitFor();
  await wait(page, 1500);
  show('payable head', clean(await sectionOf('Ödəniləsilər').locator('div').first().innerText()));
  show('payable rows', await rowsOf(sectionOf('Ödəniləsilər')));
  show('all head', clean(await sectionOf('Bütün məsrəflər').locator('div').first().innerText()));
  show('all rows', await rowsOf(sectionOf('Bütün məsrəflər')));
  show('total card', clean(await page.getByRole('heading', { name: 'Ümumi məsrəf' }).locator('..').innerText()));
  await flush(log, 'J3-1');
});
await step('J3-4 / J3-5 state chips', async () => {
  const box = page.getByRole('combobox', { name: 'Status' });
  for (const state of ['OWED', 'PARTIAL', 'PAID', 'VOID', 'RETRO']) {
    await box.selectOption(state);
    await wait(page, 1200);
    show(`state ${state} rows`, await rowsOf(sectionOf('Bütün məsrəflər'), 2));
  }
  await box.selectOption('');
  await wait(page, 1000);
  await flush(log, 'J3-5');
});
await step('J3-6 search', async () => {
  const box = page.getByRole('textbox', { name: 'Məsrəflərdə axtar' });
  await box.fill('gübrə');
  await wait(page, 1500);
  show('search rows', await rowsOf(sectionOf('Bütün məsrəflər')));
  await box.fill('');
  await wait(page, 1000);
  await flush(log, 'J3-6');
});
await step('J3-7 category', async () => {
  const box = page.getByRole('combobox', { name: 'Kateqoriya' });
  show('options', (await box.locator('option').allInnerTexts()).map(clean));
  await box.selectOption({ label: 'Əmək' });
  await wait(page, 1500);
  show('category rows', await rowsOf(sectionOf('Bütün məsrəflər')));
  await box.selectOption('');
  await wait(page, 1000);
  await flush(log, 'J3-7');
});
await step('J3-8 dates', async () => {
  await page.getByLabel('Başlanğıc tarix').first().fill('2026-09-01');
  await page.getByLabel('Son tarix').first().fill('2026-10-31');
  await wait(page, 1500);
  show('date rows', await rowsOf(sectionOf('Bütün məsrəflər')));
  await page.getByRole('button', { name: 'Təmizlə' }).first().click();
  await wait(page, 1000);
  await flush(log, 'J3-8');
});
await step('J3-9 Daha 25', async () => {
  const more = sectionOf('Bütün məsrəflər').getByRole('button', { name: /^Daha / });
  show('more', clean(await more.innerText()));
  await more.click();
  await wait(page, 1500);
  show('rows after', await sectionOf('Bütün məsrəflər').locator('tbody tr').count());
  await flush(log, 'J3-9');
});
await step('J3-16 record detail', async () => {
  await sectionOf('Bütün məsrəflər').getByRole('button', { name: /ətraflı bax$/ }).first().click();
  await wait(page, 1500);
  show('detail', await dialogText());
  await close();
  await flush(log, 'J3-16');
});
await step('J3-2 row «Ödə» with tapşıran', async () => {
  const pay = sectionOf('Ödəniləsilər').getByRole('button', { name: /^Ödə/ }).first();
  await pay.click();
  await wait(page, 1500);
  show('payment dialog', await dialogText());
  await close();
  await flush(log, 'J3-2 pay');
});
await step('J3-15 expense drawer picker', async () => {
  await page.getByRole('button', { name: 'Yeni məsrəf' }).click();
  await wait(page, 1500);
  const box = page.getByRole('dialog').getByRole('combobox').first();
  show('drawer combobox', clean((await box.getAttribute('aria-label')) ?? ''));
  await close();
  await flush(log, 'J3-15');
});

// Sərmayə.
await step('J3-11 Sərmayə', async () => {
  await go(page, '/finance?tab=capex');
  await page.getByRole('heading', { name: 'Sərmayə qələmləri' }).waitFor().catch(() => {});
  show('capex rows', await rowsOf(sectionOf('Sərmayə')));
  show('capex category options', (await page.getByRole('combobox', { name: 'Kateqoriya' }).locator('option').allInnerTexts()).map(clean).slice(0, 8));
  await flush(log, 'J3-11');
});

// Gəlir.
await step('J3-12 Gəlir sales', async () => {
  await go(page, '/finance?tab=income');
  await wait(page, 1200);
  show('sale rows', (await page.locator('table tbody tr').allInnerTexts()).slice(0, 3).map(clean));
  await page.getByRole('combobox', { name: 'Satış növü' }).first().selectOption('EXPORT');
  await wait(page, 1500);
  show('export rows', (await page.locator('table tbody tr').allInnerTexts()).slice(0, 3).map(clean));
  await page.getByRole('combobox', { name: 'Satış növü' }).first().selectOption('');
  await page.getByRole('button', { name: 'Məbləğ' }).click();
  await wait(page, 1500);
  show('sorted rows', (await page.locator('table tbody tr').allInnerTexts()).slice(0, 3).map(clean));
  await flush(log, 'J3-12');
});
await step('J3-14 other income', async () => {
  const other = page.locator('section', { has: page.getByRole('heading', { name: 'Xidmət / Digər gəlir' }) });
  show('other income', (await other.count()) ? clean(await other.first().innerText()).slice(0, 400) : 'none');
  await flush(log, 'J3-14');
});
await step('J3-13 sale detail', async () => {
  await page.getByRole('button', { name: /ətraflı bax$/ }).first().click();
  await wait(page, 1500);
  show('sale detail', await dialogText());
  await close();
  await flush(log, 'J3-13');
});

// The nisyə detail from Alacaq.
await step('J3-17 nisyə detail', async () => {
  await go(page, '/finance?tab=cash');
  await page.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
  await wait(page, 1500);
  await page.getByRole('button', { name: 'Aaf Meyvə MMC — detallar' }).first().click();
  await wait(page, 1500);
  await page.getByRole('button', { name: /GS-002 · 25\.09\.2026/ }).click();
  await wait(page, 1500);
  show('nisyə', await dialogText());
  await close();
  await flush(log, 'J3-17');
});

// The other readers.
await step('dashboard', async () => {
  await go(page, '/');
  await wait(page, 1500);
  await flush(log, 'dashboard');
});
await step('plantings season panel', async () => {
  await go(page, '/plantings');
  await wait(page, 2000);
  await flush(log, 'plantings');
});
await step('J3-18 Bütün bağlar', async () => {
  await go(page, '/finance?tab=opex');
  await pickFarm(page, 'Bütün bağlar');
  await wait(page, 1500);
  show('all-farms rows', await rowsOf(sectionOf('Bütün məsrəflər')));
  await flush(log, 'J3-18');
  await pickFarm(page, 'Quba Bağı');
});
await step('reload', async () => {
  await page.reload();
  await wait(page, 2500);
  show('rows after reload', await rowsOf(sectionOf('Bütün məsrəflər'), 2));
  await flush(log, 'reload');
});
await page.close();

// --- The Menecer and the Baxış.
for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
  log = await openAs(email);
  await step(`J3-20 ${email}`, async () => {
    await page.getByRole('heading', { name: 'Bütün məsrəflər' }).waitFor();
    await wait(page, 1500);
    show('new expense', await page.getByRole('button', { name: 'Yeni məsrəf' }).count());
    show('void buttons', await page.getByRole('button', { name: /— ləğv et$/ }).count());
    show('rows', await rowsOf(sectionOf('Bütün məsrəflər'), 2));
    await flush(log, `J3-20 ${email}`);
  });
  await page.close();
}
await browser.close();
