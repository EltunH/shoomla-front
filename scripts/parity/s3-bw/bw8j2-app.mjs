// Group BW8j sub-slice BW8j2 (docs/inventory/drafts/bw8j-finance-exports.md J2-1 .. J2-19): Alacaq / Verəcək, «Bu gün»,
// the party detail and the payments on the backend contract (`GET /v1/balances` pages with `farmId, side, page, limit`,
// `/balances/employees`, the pending crew read `/balances/wages/categories`, `/balances/wages`, `/balances/nisye`,
// `/finance/payroll-today`, `/finance/salaries/pending`, `/balances/{partyId}`, `POST /v1/payments` (+ `/wages`,
// `/employees`, `/{id}/cancel`)). Measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı:
// the cards, «Bu gün», Alacaq (an age chip, a party detail), Verəcək (type, sort, a date range), a supplier payment
// with two picked records, a customer receipt, a crew payment, an employee payment when one is owed, a payment void;
// then the other readers of the same data: the cashbook after the payments, the Məsrəf «Veriləcəklər» strip, the
// Reyestr parties and staff, «Bütün bağlar», a reload; then the Menecer and the Baxış. After every step it prints the
// watched calls (method, path, query or body keys), the /v1 answers >= 400, the console errors, the toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8j2-app.mjs [width] > scripts/parity/s3-bw/out/bw8j2-app-<width>.txt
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

const WATCHED =
  /^\/v1\/(balances|payments|finance\/payroll-today|finance\/salaries\/pending|dashboard|users\/cash-persons|employees|accounts)(\/|$)/;
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    let keys = '';
    if (r.method() === 'GET') {
      keys = ` ?${[...url.searchParams.keys()].toSorted().join(',')}`;
      if (url.searchParams.has('side')) keys += ` side=${url.searchParams.get('side')}`;
      if (url.searchParams.get('farmId') === 'all') keys += ' farmId=all';
    } else {
      try {
        const json = r.postDataJSON();
        if (json) {
          keys = ` body {${Object.keys(json).toSorted().join(',')}}`;
          if (json.targets) keys += ` targets=${JSON.stringify(json.targets)}`;
        }
      } catch {}
    }
    log.calls.push(`${r.method()} ${url.pathname.replace(/pay-\d+/g, ':id')}${keys}`);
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
  show(`${tag} bad`, log.bad);
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} overflow`, await overflow(page));
  log.calls.length = 0;
  log.bad.length = 0;
};
const openAs = async (email, path = '/finance?tab=cash') => {
  page = await openApp(browser, path, width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith(path.split('?')[0])) await go(page, path);
  return log;
};
const card = (label) => page.getByRole('button', { name: new RegExp(`^${label}`) }).first();
const sectionOf = (heading) =>
  page.locator('section', { has: page.getByRole('heading', { name: new RegExp(`^${heading}`) }) }).first();
const text = async (locator, max = 700) => clean(await locator.innerText()).slice(0, max);
const cards = async () =>
  Promise.all(
    ['Bu gün', 'Alacaq — kənar', 'Alacaq — bağlararası', 'Verəcək — kənar', 'Verəcək — bağlararası'].map(
      async (label) => clean(await card(label).innerText()),
    ),
  );
const dialog = (name) => page.getByRole('dialog', { name });
const pick = async (host, label, option) => {
  await host.getByRole('combobox', { name: label }).click();
  await wait(page, 500);
  await host.getByRole('option', { name: option, exact: true }).click();
  await wait(page, 400);
};
const pay = async (tag, title, { amount, assigned, receiver, picks = 0 } = {}) => {
  await page.getByRole('button', { name: title, exact: true }).first().click();
  const host = dialog(title);
  await host.waitFor();
  await wait(page, 1200);
  show(`${tag} dialog`, await text(host, 900));
  const payer = host.getByRole('combobox', { name: /^Ödəyən/ });
  if (await payer.count()) show(`${tag} payer prefill`, await payer.inputValue());
  // A picked row's button turns into «Ləğv»: the next free one is always the first «Seç».
  for (let index = 0; index < picks; index += 1) {
    await host.getByRole('button', { name: 'Seç', exact: true }).first().click();
    await wait(page, 700);
  }
  if (amount) await host.getByRole('textbox', { name: /^Məbləğ/ }).fill(amount);
  if (assigned) await pick(host, /^Ödənişi tapşıran/, assigned);
  if (receiver) await pick(host, /^Qəbul edən/, receiver);
  await wait(page, 900);
  const save = host.getByRole('button', { name: 'Ödənişi qeyd et' });
  show(`${tag} save enabled`, await save.isEnabled());
  show(`${tag} dialog overflow`, await overflow(page));
  await save.click();
  await wait(page, 1800);
  show(`${tag} dialog open`, await host.count());
};

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
await step('J2-7 the section cards, J2-6 «Bu gün»', async () => {
  await wait(page, 1200);
  show('cards', await cards());
  show('pay today', await text(sectionOf('Verəcəyik — bu gün')));
  show('collect today', await text(sectionOf('Alacağıq — bu gün')));
  await flush(log, 'today');
});
await step('J2-1, J2-2, J2-5 Alacaq: rows, the age chip «90+», the party detail', async () => {
  await card('Alacaq — kənar').click();
  await wait(page, 1500);
  const section = sectionOf('Alacaq — kənar tərəflər');
  show('receivables', await text(section, 1200));
  await section.getByRole('button', { name: /^90\+/ }).click();
  await wait(page, 800);
  show('receivables 90+', await text(section, 900));
  await section.getByRole('button', { name: 'Hamısı ×' }).click();
  await wait(page, 500);
  await section.getByRole('button', { name: 'Aaf Meyvə MMC — detallar' }).click();
  const detail = dialog('Aaf Meyvə MMC');
  await detail.waitFor();
  await wait(page, 1200);
  show('party detail', await text(detail, 900));
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await flush(log, 'receivables');
});
await step('J2-3 Verəcək: rows, type «Təchizatçı», sort «tarix», a date range', async () => {
  await card('Verəcək — kənar').click();
  await wait(page, 1500);
  const section = sectionOf('Verəcək — kənar tərəflər');
  show('payables', await text(section, 1400));
  await section.getByRole('button', { name: 'Təchizatçı', exact: true }).click();
  await wait(page, 600);
  show('payables suppliers', await text(section, 700));
  await section.getByRole('button', { name: 'Hamısı', exact: true }).click();
  await section.getByRole('button', { name: /tarix/i }).first().click();
  await wait(page, 600);
  await section.getByLabel('Bu tarixdən').fill('2026-09-01');
  await wait(page, 800);
  show('payables range', await text(section, 400));
  await section.getByRole('button', { name: 'təmizlə' }).click();
  await wait(page, 500);
  await flush(log, 'payables');
});
await step('J2-9, J2-17 pay AgroKimya MMC 1 ₼, two records picked, payer prefilled', async () => {
  await pay('supplier', 'Ödə — AgroKimya MMC', { picks: 2, amount: '1', assigned: 'Elşən Quliyev' });
  await flush(log, 'supplier');
});
await step('J2-4, J2-11 pay the crew «Həmyəlidən gələnlər» 1 ₼', async () => {
  await pay('crew', 'Ödə — Həmyəlidən gələnlər', { amount: '1', assigned: 'Elşən Quliyev' });
  await flush(log, 'crew');
});
await step('J2-12 pay an owed monthly employee 1 ₼ (when Verəcək lists one)', async () => {
  const section = sectionOf('Verəcək — kənar tərəflər');
  const chip = section.getByRole('button', { name: 'İşçi (aylıq)', exact: true });
  show('employee chip', await chip.count());
  if (await chip.count()) {
    await chip.click();
    await wait(page, 600);
    const button = section.getByRole('button', { name: /^Ödə — / }).first();
    const title = await button.getAttribute('aria-label');
    show('employee row', title);
    await section.getByRole('button', { name: 'Hamısı', exact: true }).click();
    await pay('employee', title, { amount: '1', assigned: 'Elşən Quliyev' });
  }
  await flush(log, 'employee');
});
await step('J2-10 Aaf Meyvə MMC pays 1 ₼, received by Elşən Quliyev', async () => {
  await card('Alacaq — kənar').click();
  await wait(page, 1200);
  await pay('customer', 'Ödəniş al — Aaf Meyvə MMC', { amount: '1', receiver: 'Elşən Quliyev' });
  await flush(log, 'customer');
});
await step('J2-14, J2-15 the cashbook after the payments; void the last ÖD', async () => {
  const rows = (await page.locator('table tbody tr').allInnerTexts()).map(clean);
  show('cashbook first rows', rows.slice(0, 5));
  const voidButton = page.getByRole('button', { name: /ödənişini ləğv et$/ }).first();
  show('void button', await voidButton.getAttribute('aria-label'));
  await voidButton.click();
  const host = dialog('Maliyyə qeydini ləğv et?');
  await host.waitFor();
  await host.getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('canlı yoxlama');
  await host.getByRole('button', { name: 'Ləğv et' }).click();
  await wait(page, 1500);
  show('cards after', await cards());
  await flush(log, 'void');
});
await step('readers: the Məsrəf «Veriləcəklər» strip', async () => {
  await go(page, '/finance?tab=opex');
  await wait(page, 1500);
  show('strip', await text(page.locator('section', { has: page.getByRole('heading', { name: 'Veriləcəklər' }) }).first(), 700));
  await flush(log, 'strip');
});
await step('readers: Reyestr parties and staff (balances)', async () => {
  await go(page, '/registry/parties');
  await wait(page, 1500);
  show('parties', clean(await page.locator('main').innerText()).slice(0, 500));
  await go(page, '/registry/staff');
  await wait(page, 1500);
  show('staff', clean(await page.locator('main').innerText()).slice(0, 400));
  await flush(log, 'registry');
});
await step('J2-19 «Bütün bağlar»: Verəcək, no «Ödə»', async () => {
  await go(page, '/finance?tab=cash');
  await pickFarm(page, 'Bütün bağlar');
  await wait(page, 1500);
  show('cards all', await cards());
  await card('Verəcək — kənar').click();
  await wait(page, 1500);
  show('payables all', await text(sectionOf('Verəcək — kənar tərəflər'), 900));
  show('pay buttons all', await page.getByRole('button', { name: /^Ödə — / }).count());
  await flush(log, 'all farms');
  await pickFarm(page, 'Quba Bağı');
});
await step('reload keeps the screen', async () => {
  await page.reload();
  await wait(page, 2500);
  show('cards reload', await cards().catch(() => 'no cards'));
  await flush(log, 'reload');
});
await page.context().close();

for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
  await step(`J2-18 ${email}`, async () => {
    log = await openAs(email);
    await pickFarm(page, 'Quba Bağı');
    await card('Verəcək — kənar').click();
    await wait(page, 1500);
    show(`${email} pay buttons`, await page.getByRole('button', { name: /^Ödə — / }).evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label'))));
    await flush(log, email);
    await page.context().close();
  });
}
await browser.close();
