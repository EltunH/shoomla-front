// Group BW8j sub-slice BW8j6 (docs/inventory/drafts/bw8j-finance-exports.md J6-1 .. J6-18): the shipments and the
// storage lots on the backend contract. A load card is `GET /v1/finance/sales/{id}/card?farmId`; the reminder, close and
// reopen send `{farmId, days}`, `{farmId}`, `{farmId, reason}`. Purchase lots are `GET / POST /v1/finance/lots`
// (+ `/{id}?farmId`), by product and sort ids (owner Q567 a); the own-harvest lots, the form's options and figures, the
// lot closing and the shipment list stay pending (BR-59, BR-08, BR-61). Measured on http://localhost:5173 (dev server:
// npx vite). The Sahib on Quba Bağı: Göndərmələr, the GS-002 load card (reminder 45, close, reopen), Saxlama lotları, a new
// purchase lot (Armud «Konfrans» 100 kq × 0,90 ₼, cash), its card and its closing, then the readers of the same data (the
// sale drawer's lot-only sort, Gəlir, Maya, the dashboard), a reload and «Bütün bağlar». After every step it prints the
// shipment and lot reads (path, query keys), the writes (body keys), the /v1 answers >= 400, the console errors, the
// toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8j6-app.mjs [width] > scripts/parity/s3-bw/out/bw8j6-app-<width>.txt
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
  await wait(p, 2200);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

/** openapi query and body keys (+ the pending BR-59 keys of a purchase lot). */
const READ_KEYS = [
  [/^\/v1\/finance\/sales\/[^/]+\/card$/, ['farmId']],
  [/^\/v1\/finance\/lots$/, ['page', 'limit', 'farmId', 'varietyId', 'on']],
  [/^\/v1\/finance\/lots\/[^/]+$/, ['farmId']],
];
const WRITE_KEYS = [
  [/^\/v1\/finance\/sales\/[^/]+\/reminder$/, ['farmId', 'days']],
  [/^\/v1\/finance\/sales\/[^/]+\/close$/, ['farmId']],
  [/^\/v1\/finance\/sales\/[^/]+\/reopen$/, ['farmId', 'reason']],
  [
    /^\/v1\/finance\/lots$/,
    [
      'clientUuid',
      'farmId',
      'businessDate',
      'productId',
      'lines',
      'partyId',
      'payMethod',
      'dueDate',
      'assignedById',
      'paidById',
      'note',
      'location',
      'warnDays',
    ],
  ],
];
const WATCHED = /^\/v1\/finance\/(sales\/[^/]+\/|lots|storage-lots|shipments)/;
function watch(p) {
  const log = { bad: [], reads: [], writes: [], undeclared: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    const path = url.pathname;
    if (!WATCHED.test(path)) return;
    const keys = [...url.searchParams.keys()].toSorted();
    if (r.method() === 'GET') {
      log.reads.push(
        `${path.replace(/[0-9a-f-]{20,}|lot-[\w-]+|ev-[\w-]+/g, ':id')}?${keys.join('&')} farmId=${url.searchParams.get('farmId')}`,
      );
      const declared = READ_KEYS.find(([re]) => re.test(path))?.[1];
      if (declared) for (const key of keys) if (!declared.includes(key)) log.undeclared.push(`${key} on ${path}`);
      return;
    }
    let body = {};
    try {
      body = JSON.parse(r.postData() ?? '{}');
    } catch {}
    log.writes.push(`${r.method()} ${path} ${JSON.stringify(body)}`);
    const declared = WRITE_KEYS.find(([re]) => re.test(path))?.[1];
    if (declared)
      for (const key of Object.keys(body)) if (!declared.includes(key)) log.undeclared.push(`${key} on ${path}`);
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

page = await openApp(browser, '/finance?tab=shipments', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await wait(page, 3000);

await step('Göndərmələr', async () => {
  await go(page, '/finance?tab=cost-price');
  await go(page, '/finance?tab=shipments');
  const card = page.getByRole('heading', { name: /^Göndərmələr/ }).locator('xpath=../..');
  show('list', await text(card, 700));
  await flush(log, 'Göndərmələr');
});
await step('GS-002 load card', async () => {
  await page.getByRole('button', { name: 'GS-002 — partiya kartını aç' }).click();
  await wait(page, 2000);
  const dialog = page.getByRole('dialog').first();
  show('card', await text(dialog, 900));
  await flush(log, 'card');
});
await step('reminder 45', async () => {
  const days = page.getByRole('spinbutton', { name: 'Xatırlatma (gün)' });
  await days.fill('45');
  await days.press('Tab');
  await wait(page, 1500);
  await flush(log, 'reminder');
});
await step('close and reopen', async () => {
  await page.getByRole('button', { name: 'Göndərməni sonlandır' }).click();
  await wait(page, 600);
  await page.getByRole('dialog', { name: 'Göndərmə sonlandırılsın?' }).getByRole('button', { name: 'Təsdiqlə' }).click();
  await wait(page, 2000);
  show('closed card', await text(page.getByRole('dialog').first(), 300));
  await flush(log, 'close');
  await page.getByRole('button', { name: 'Yenidən aç' }).click();
  await wait(page, 600);
  const ask = page.getByRole('dialog', { name: 'Göndərmə yenidən açılsın?' });
  await ask.getByLabel('Səbəb (məcburi)').fill('hesab dəyişdi');
  await ask.getByRole('button', { name: 'Təsdiqlə' }).click();
  await wait(page, 2000);
  await flush(log, 'reopen');
  await page.keyboard.press('Escape');
  await wait(page, 600);
});
await step('Saxlama lotları', async () => {
  await go(page, '/finance?tab=storage-lots');
  show('lots table', await text(page.locator('table').first(), 600));
  await flush(log, 'lots');
});
await step('new purchase lot', async () => {
  await page.getByRole('button', { name: 'Yeni lot' }).click();
  await wait(page, 1500);
  const form = page.getByRole('dialog', { name: 'Yeni saxlama lotu' });
  await form.getByRole('button', { name: 'Alış (ticarət malı)' }).click();
  await wait(page, 600);
  await form.getByRole('combobox', { name: /^Məhsul/ }).selectOption({ label: 'Armud' });
  await wait(page, 600);
  await choose(form, '1-ci sətir: sort', 'Konf', /^Konfrans/);
  await form.getByRole('textbox', { name: '1-ci sətir: kq' }).fill('100');
  await form.getByRole('textbox', { name: '1-ci sətir: ₼/kq' }).fill('0,9');
  await choose(form, /^Satıcı/, 'Box', /^Box Pak MMC/);
  await choose(form, /^Tapşıran/, 'Elşən', /^Elşən Quliyev/);
  await choose(form, /^Ödəyən/, 'Elşən', /^Elşən Quliyev/);
  await wait(page, 1500);
  await form.getByRole('button', { name: 'Lotu yarat' }).click();
  await wait(page, 2500);
  const card = page.getByRole('dialog').first();
  show('created card', await text(card, 900));
  await flush(log, 'purchase lot');
});
await step('sale drawer lot-only sort', async () => {
  // The created lot's card is open: close it first.
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await go(page, '/finance?tab=income');
  await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await wait(page, 1500);
  const box = page.getByRole('dialog').getByRole('combobox', { name: /^Məhsul & sort/ });
  await box.click();
  await box.fill('Konf');
  await wait(page, 600);
  show('lot-only options', (await page.getByRole('option').allInnerTexts()).map(clean));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await flush(log, 'sale drawer');
  await go(page, '/finance?tab=storage-lots');
  await page.getByRole('button', { name: 'LT-003 — lot kartını aç' }).click();
  await wait(page, 1500);
  await flush(log, 'lot card again');
});
await step('purchase lot closing (pending BR-59)', async () => {
  const card = page.getByRole('dialog').first();
  await card.getByRole('button', { name: 'Yekunlaşdır' }).click();
  await wait(page, 600);
  await page.getByRole('dialog', { name: /Lot yekunlaşdırılsın|yekun/i }).getByRole('button', { name: 'Yekunlaşdır' }).click();
  await wait(page, 2000);
  await flush(log, 'lot close');
  await page.keyboard.press('Escape');
  await wait(page, 800);
  show('lots table after', await text(page.locator('table').first(), 700));
  await flush(log, 'lots after');
});
await step('readers: Gəlir, Maya, dashboard', async () => {
  await go(page, '/finance?tab=income');
  await flush(log, 'Gəlir');
  await go(page, '/finance?tab=cost-price');
  await flush(log, 'Maya');
  await go(page, '/');
  await flush(log, 'dashboard');
});
await step('reload lots', async () => {
  await page.goto(page.url().replace(/\/[^/]*$/, '/finance?tab=storage-lots'));
  await page.waitForLoadState('networkidle');
  await wait(page, 2500);
  show('lots after reload', await text(page.locator('table').first(), 300));
  await flush(log, 'reload');
});
await step('Bütün bağlar', async () => {
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(page, 3500);
  show('all farms lots', await text(page.locator('table').first(), 400));
  show('new lot button', await page.getByRole('button', { name: 'Yeni lot' }).count());
  await flush(log, 'Bütün bağlar lots');
  await go(page, '/finance?tab=shipments');
  await flush(log, 'Bütün bağlar shipments');
});
await browser.close();
