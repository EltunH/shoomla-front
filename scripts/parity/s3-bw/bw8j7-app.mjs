// Group BW8j sub-slice BW8j7 (docs/inventory/drafts/bw8j-finance-exports.md J7-1 .. J7-16): the monthly salaries on the
// backend contract. The month's payroll is `GET /v1/finance/salaries?farmId&month&page&limit` (every page); a booking is
// `POST /v1/finance/salaries/calculate {clientUuid, farmId, month, assignedById, paidById?, earlyReason?, lateReason?,
// rows[{employeeId, amount?, note?, paidNow?}]}`; the dialog figures stay on the pending preview (BR-08). Measured on
// http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: Məsrəf (the banner), «Maaş hesabla» of the
// previous month (Elşən paid, Rauf owed, the payer from the cash list), the booked month again, then the readers of the
// same data (Kassa «Bu gün» and the balances, Reyestr › İşçilər, the dashboard), a reload, «Bütün bağlar», and the
// Menecer (no salary read). After every step it prints the salary reads (path, query keys), the writes (body keys), the
// /v1 answers >= 400, the console errors, the toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8j7-app.mjs [width] > scripts/parity/s3-bw/out/bw8j7-app-<width>.txt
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

/** openapi query and body keys. */
const READ_KEYS = [
  [/^\/v1\/finance\/salaries$/, ['farmId', 'month', 'page', 'limit']],
  [/^\/v1\/finance\/salaries\/pending$/, ['farmId', 'page', 'limit', 'dueOnly']],
];
const WRITE_KEYS = [
  [
    /^\/v1\/finance\/salaries\/calculate$/,
    ['clientUuid', 'farmId', 'month', 'assignedById', 'paidById', 'lateReason', 'earlyReason', 'rows'],
  ],
];
const ROW_KEYS = ['employeeId', 'amount', 'note', 'paidNow', 'retro'];
const WATCHED = /^\/v1\/(finance\/salaries|finance\/payroll-today|users\/cash-persons|payments)/;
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
      if (declared) for (const key of keys) if (!declared.includes(key)) log.undeclared.push(`${key} on ${path}`);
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
      for (const row of body.rows ?? [])
        for (const key of Object.keys(row)) if (!ROW_KEYS.includes(key)) log.undeclared.push(`rows[].${key} on ${path}`);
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
const banner = () => page.getByRole('heading', { name: 'Aylıq maaşlar' }).locator('xpath=../../..');
const previousMonth = (() => {
  const now = new Date();
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return first.toISOString().slice(0, 7);
})();

page = await openApp(browser, '/finance?tab=opex', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await wait(page, 3000);

await step('Məsrəf banner', async () => {
  show('banner', await text(banner(), 300));
  await flush(log, 'banner');
});
await step(`«Maaş hesabla» ${previousMonth}`, async () => {
  await page.getByRole('button', { name: 'Maaş hesabla' }).click();
  await wait(page, 1500);
  const dialog = page.getByRole('dialog').first();
  await dialog.getByLabel('Ay', { exact: true }).fill(previousMonth);
  await wait(page, 2000);
  show('dialog', await text(dialog, 900));
  await flush(log, 'dialog');
});
await step('book: Elşən paid, Rauf owed', async () => {
  const dialog = page.getByRole('dialog').first();
  await dialog.getByRole('button', { name: 'Veriləcək' }).nth(1).click();
  await choose(dialog, /^Tapşırıq verən/, 'Rauf', /^Rauf Hüseynov/);
  await wait(page, 800);
  const payer = dialog.getByRole('combobox', { name: /^Ödəyən/ });
  await payer.click();
  await wait(page, 500);
  show('payer options', (await page.getByRole('option').allInnerTexts()).map(clean));
  await page.getByRole('option', { name: /^Elçin Şəfa/ }).first().click();
  await wait(page, 1500);
  show('footer', await text(dialog, 1200));
  await dialog.getByRole('button', { name: 'Təsdiqlə' }).click();
  await wait(page, 2500);
  await flush(log, 'booking');
});
await step('the booked month again', async () => {
  await page.getByRole('button', { name: 'Maaş hesabla' }).click();
  await wait(page, 1500);
  const dialog = page.getByRole('dialog').first();
  await dialog.getByLabel('Ay', { exact: true }).fill(previousMonth);
  await wait(page, 2000);
  show('booked dialog', await text(dialog, 900));
  await dialog.getByRole('button', { name: 'İmtina' }).click();
  await wait(page, 800);
  show('banner after', await text(banner(), 300));
  await flush(log, 'booked month');
});
await step('readers: Kassa «Bu gün» and balances', async () => {
  await go(page, '/finance?tab=cash');
  await wait(page, 1000);
  show('cash main', await text(page.locator('main'), 1600));
  await flush(log, 'Kassa');
});
await step('readers: Reyestr › İşçilər', async () => {
  await go(page, '/registry/staff');
  show('staff', await text(page.locator('table').first(), 700));
  await flush(log, 'Reyestr staff');
});
await step('readers: dashboard', async () => {
  await go(page, '/');
  await flush(log, 'dashboard');
});
await step('reload Məsrəf', async () => {
  await page.goto(page.url().replace(/\/[^/]*$/, '/finance?tab=opex'));
  await page.waitForLoadState('networkidle');
  await wait(page, 2500);
  show('banner after reload', await text(banner(), 300));
  await flush(log, 'reload');
});
await step('Bütün bağlar', async () => {
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(page, 3500);
  show('all farms banner', await text(banner(), 300));
  show('Maaş hesabla disabled', await page.getByRole('button', { name: 'Maaş hesabla' }).isDisabled());
  await flush(log, 'Bütün bağlar opex');
  await go(page, '/finance?tab=cash');
  await flush(log, 'Bütün bağlar cash');
});
await step('Menecer', async () => {
  await page.context().close();
  page = await openApp(browser, '/finance?tab=opex', width, 900, 'menecer@shoomla.az');
  const manager = watch(page);
  await wait(page, 3000);
  show('manager banner', await text(banner(), 300));
  show('Maaş hesabla buttons', await page.getByRole('button', { name: 'Maaş hesabla' }).count());
  await flush(manager, 'Menecer opex');
  await go(page, '/finance?tab=cash');
  await wait(page, 1000);
  show('manager cash', await text(page.locator('main'), 900));
  await flush(manager, 'Menecer cash');
});
await browser.close();
