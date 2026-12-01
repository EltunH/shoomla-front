// Group BW8j sub-slice BW8j1 (docs/inventory/drafts/bw8j-finance-exports.md J1-1 .. J1-20): the kassa on the backend
// contract (`GET /v1/accounts/cash` without a query, `GET /v1/accounts/cashbook` rows as `CashbookLineResponseDTO`,
// `GET /v1/cash-operations?op=OPENING`, `GET /v1/users/cash-persons` + `/v1/employees?cashDirection`, the cash operation
// bodies with `paidById` / `receivedById` / `partyId`, the voids with `{farmId, reason}`, the count and its pending
// void, `GET /v1/dashboard/summary?farmId=all` for the «Bütün bağlar» total). Measured on http://localhost:5173 (dev
// server: npx vite). The Sahib on Quba Bağı: the cards and the cashbook, the chips, the search, a cash in with a party
// received by the owner, a cash out, a transfer to Şamaxı paid by the owner, a count and its void, a KS void; then the
// other readers of the same data: a tara ship with a deposit and a credit purchase with a beh (their cashbook rows),
// the finance tabs, the users list kassa cell, «Bütün bağlar», a reload; then the Menecer and the Baxış (read only).
// After every step it prints the watched calls (method, path, query or body keys), the /v1 answers >= 400, the console
// errors, the toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8j1-app.mjs [width] > scripts/parity/s3-bw/out/bw8j1-app-<width>.txt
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

const WATCHED =
  /^\/v1\/(accounts|cash-operations|cash-counts|payments|inter-farm|dashboard|users\/cash-persons|employees|tara-moves|purchases)(\/|$)/;
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    let keys = '';
    if (r.method() === 'GET') {
      keys = ` ?${[...url.searchParams.keys()].toSorted().join(',')}`;
      if (url.searchParams.has('kind')) keys += ` kind=${url.searchParams.get('kind')}`;
      if (url.searchParams.has('q')) keys += ` q=${url.searchParams.get('q')}`;
    } else {
      try {
        const json = r.postDataJSON();
        if (json) keys = ` body {${Object.keys(json).toSorted().join(',')}}`;
      } catch {}
    }
    log.calls.push(`${r.method()} ${url.pathname.replace(/[0-9a-f-]{8,}|ks-\d+|pay-[\w-]+/g, ':id')}${keys}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 240);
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
const openAs = async (email, path = '/finance?tab=cash') => {
  page = await openApp(browser, path, width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith(path.split('?')[0])) await go(page, path);
  return log;
};

const book = () =>
  page.locator('div', { has: page.getByRole('heading', { name: 'Kassa hərəkətləri' }) }).last();
const bookRows = async () => (await page.locator('table tbody tr').allInnerTexts()).map(clean);
const cards = async () =>
  (await page.getByText(/— kassa qalığı$|^Ümumi kassa qalığı$/).evaluateAll((nodes) =>
    nodes.map((n) => n.parentElement.innerText),
  )).map(clean);
const readers = async (tag) => {
  await wait(page, 800);
  show(`${tag} cards`, await cards());
  show(`${tag} cashbook first rows`, (await bookRows()).slice(0, 6));
  show(`${tag} older line`, (await page.getByText(/daha köhnə hərəkət|Daha köhnə hərəkətlər/).allInnerTexts()).map(clean));
  show(`${tag} overflow`, await overflow(page));
};
const drawer = () => page.getByRole('dialog', { name: 'Kassa əməliyyatı' });
const openOp = async (op) => {
  await page.getByRole('button', { name: 'Kassa əməliyyatı' }).first().click();
  await drawer().waitFor();
  await wait(page, 600);
  await drawer().getByRole('combobox', { name: 'Əməliyyat növü' }).selectOption(op);
  await wait(page, 600);
};
const pick = async (host, label, option) => {
  await host.getByRole('combobox', { name: label }).click();
  await wait(page, 500);
  await host.getByRole('option', { name: option, exact: true }).click();
  await wait(page, 400);
};
const options = async (host, label) => {
  const box = host.getByRole('combobox', { name: label });
  await box.click();
  await wait(page, 600);
  // The picker's own list (not the form's <select> options).
  const names = (await box.locator('xpath=..').getByRole('option').allInnerTexts()).map(clean);
  await page.keyboard.press('Escape');
  return names;
};
const saveOp = async (tag) => {
  await wait(page, 800);
  show(`${tag} save enabled`, await drawer().getByRole('button', { name: 'Əməliyyatı qeyd et' }).isEnabled());
  show(`${tag} drawer overflow`, await overflow(page));
  await drawer().getByRole('button', { name: 'Əməliyyatı qeyd et' }).click();
  await wait(page, 1500);
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} drawer open`, await drawer().count());
};
const voidRow = async (tag, label, reason) => {
  await page.getByRole('button', { name: label }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Maliyyə qeydini ləğv et?' });
  await dialog.waitFor();
  show(`${tag} dialog text`, clean(await dialog.innerText()).slice(0, 220));
  await dialog.getByRole('textbox', { name: 'Ləğv səbəbi' }).fill(reason);
  await dialog.getByRole('button', { name: 'Ləğv et' }).click();
  await wait(page, 1500);
  show(`${tag} toasts`, await toasts(page));
};

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
await step('J1-1, J1-4 the cards and the cashbook', async () => {
  await readers('open');
  flush(log, 'open');
});
await step('J1-5 chip «Anbar alışı», then «ÖD — alınan» (J1-8 strip)', async () => {
  await page.getByRole('button', { name: 'Anbar alışı', exact: true }).click();
  await wait(page, 1200);
  show('chip PURCHASE rows', (await bookRows()).slice(0, 4));
  await page.getByRole('button', { name: 'ÖD — alınan', exact: true }).click();
  await wait(page, 1200);
  show('chip PAYMENT_IN strip', (await page.getByText(/^Cəmi alınan/).allInnerTexts()).map(clean));
  show('chip PAYMENT_IN rows', (await bookRows()).slice(0, 3));
  await page.getByRole('button', { name: 'Hamısı', exact: true }).click();
  await wait(page, 1000);
  flush(log, 'chips');
});
await step('J1-6 search «kredit», then «k»', async () => {
  const box = page.getByRole('textbox', { name: 'Kassa hərəkətlərində axtar' });
  await box.fill('kredit');
  await wait(page, 1200);
  show('search kredit rows', await bookRows());
  await box.fill('k');
  await wait(page, 1200);
  show('search k rows count', (await bookRows()).length);
  await box.fill('');
  await wait(page, 1000);
  flush(log, 'search');
});
await step('J1-7 a row opens its detail', async () => {
  await page.locator('table tbody tr').first().getByRole('button').first().click();
  const dialog = page.getByRole('dialog').first();
  await dialog.waitFor();
  show('detail', clean(await dialog.innerText()).slice(0, 300));
  await page.keyboard.press('Escape');
  await wait(page, 500);
  flush(log, 'detail');
});
await step('J1-11, J1-12, J1-18 «Mədaxil (digər)» 2 ₼ from Bakı received by the owner', async () => {
  await openOp('CASH_IN');
  show('receivers', await options(drawer(), /^Qəbul edən/));
  await pick(drawer(), /^Tərəf/, 'Bakı Marketləri ASC');
  await drawer().getByRole('textbox', { name: /^Məbləğ/ }).fill('2');
  await drawer().getByRole('textbox', { name: /^Qeyd/ }).fill('Araz bəy');
  await pick(drawer(), /^Qəbul edən/, 'Elçin Şəfa');
  await saveOp('cash in');
  flush(log, 'cash in');
});
await step('J1-13 «Məxaric (digər)» 1 ₼ paid by Rauf', async () => {
  await openOp('CASH_OUT');
  show('payers', await options(drawer(), /^Ödəyən/));
  await drawer().getByRole('textbox', { name: /^Məbləğ/ }).fill('1');
  await pick(drawer(), /^Tapşırıq verən/, 'Elşən Quliyev');
  await pick(drawer(), /^Ödəyən/, 'Rauf Hüseynov');
  show('cash out note error', (await drawer().getByText(/səbəb qeydi məcburidir/).count()) > 0);
  await drawer().getByRole('textbox', { name: /^Qeyd/ }).fill('kredit faizi');
  await saveOp('cash out');
  flush(log, 'cash out');
});
await step('J1-14 transfer 1 ₼ to Şamaxı, sent by the owner, debt on', async () => {
  await openOp('TRANSFER');
  await drawer().getByRole('button', { name: /^Pul göndər/ }).click();
  await drawer().getByRole('combobox', { name: /^Digər bağ/ }).selectOption({ label: 'Şamaxı Bağı' });
  await wait(page, 600);
  await drawer().getByRole('textbox', { name: /^Məbləğ/ }).fill('1');
  await pick(drawer(), /^Tapşırıq verən/, 'Elşən Quliyev');
  show('transfer senders', await options(drawer(), /^Ödəyən/));
  await pick(drawer(), /^Ödəyən/, 'Elçin Şəfa');
  await saveOp('transfer');
  flush(log, 'transfer');
});
await step('J1-15 the opening read and the kinds offered', async () => {
  await page.getByRole('button', { name: 'Kassa əməliyyatı' }).first().click();
  await drawer().waitFor();
  await wait(page, 800);
  show(
    'kinds',
    await drawer().getByRole('combobox', { name: 'Əməliyyat növü' }).locator('option').allInnerTexts(),
  );
  await drawer().getByRole('button', { name: 'Ləğv et' }).first().click().catch(() => page.keyboard.press('Escape'));
  await wait(page, 600);
  flush(log, 'opening');
});
await step('J1-17 «Kassanı say» 1 000 ₼ with a reason', async () => {
  await page.getByRole('button', { name: 'Kassanı say' }).first().click();
  const dialog = page.getByRole('dialog', { name: /^Kassa sayımı/ });
  await dialog.waitFor();
  await dialog.getByRole('textbox', { name: /^Sayılan məbləğ/ }).fill('1 000');
  await wait(page, 1200);
  show('count figures', clean(await dialog.innerText()).slice(0, 260));
  await dialog.getByRole('textbox', { name: /^Fərqin səbəbi/ }).fill('sayım fərqi');
  await wait(page, 400);
  await dialog.getByRole('button', { name: 'Sayımı qeyd et' }).click();
  await wait(page, 1500);
  show('count toasts', await toasts(page));
  await readers('after count');
  flush(log, 'count');
});
await step('J1-10 the count row ×, then a KS row × (J1-9)', async () => {
  await voidRow('count void', /sayımını ləğv et$/, 'səhv sayım');
  await readers('after count void');
  await voidRow('KS void', /əməliyyatını ləğv et$/, 'səhv yazılıb');
  await readers('after KS void');
  flush(log, 'voids');
});
await step('readers: a tara ship with a deposit (its cashbook row)', async () => {
  await go(page, '/materials');
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1500);
  await page.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  const form = page.getByRole('dialog', { name: 'Tara qəbzi' });
  await form.getByTestId('tara-balance').waitFor();
  await form.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('gonder');
  await form.getByRole('spinbutton', { name: /^Say/ }).fill('2');
  await pick(form, /^Hara\b/, 'Bakı Marketləri ASC');
  await form.getByRole('spinbutton', { name: /^Depozit/ }).fill('3');
  await pick(form, /^Qəbul edən/, 'Elşən Quliyev');
  await form.getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(page, 1500);
  show('tara toasts', await toasts(page));
  await go(page, '/finance?tab=cash');
  await page.getByRole('textbox', { name: 'Kassa hərəkətlərində axtar' }).fill('Tara depoziti');
  await wait(page, 1200);
  show('tara deposit rows', await bookRows());
  await page.getByRole('textbox', { name: 'Kassa hərəkətlərində axtar' }).fill('');
  flush(log, 'tara deposit');
});
await step('readers: a credit purchase with a beh (its ÖD row)', async () => {
  await go(page, '/materials');
  // The tab store keeps «Tara» from the step above.
  await page.getByRole('button', { name: 'Anbar', exact: true }).click();
  await wait(page, 1200);
  await page.getByRole('button', { name: 'Alış', exact: true }).click();
  const host = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
  await host.waitFor();
  const fillPick = async (label, query, option) => {
    await host.getByRole('combobox', { name: label }).fill(query);
    await host.getByRole('option', { name: option }).click();
  };
  await wait(page, 800);
  await fillPick(/^Material/, 'karb', 'Karbamid');
  await host.getByLabel(/^Miqdar/).fill('10');
  await host.getByLabel(/^Alış qiyməti/).fill('1,2');
  await host.getByLabel(/^Tip/).selectOption('EXPENSE');
  await host.getByLabel(/^Ödəniş/).selectOption('CREDIT');
  await fillPick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
  await fillPick(/^Təchizatçı/, 'agro', 'AgroKimya MMC');
  await host.getByLabel(/^Beh/).fill('2');
  await fillPick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
  await wait(page, 800);
  await host.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1500);
  show('purchase toasts', await toasts(page));
  await go(page, '/finance?tab=cash');
  await page.getByRole('button', { name: 'ÖD — verilən', exact: true }).click();
  await wait(page, 1200);
  show('ÖD out strip', (await page.getByText(/^Cəmi verilən/).allInnerTexts()).map(clean));
  show('ÖD out rows', (await bookRows()).slice(0, 3));
  await page.getByRole('button', { name: 'Hamısı', exact: true }).click();
  flush(log, 'purchase beh');
});
await step('readers: the other finance tabs', async () => {
  for (const tab of ['income', 'opex', 'capex', 'cost-price']) {
    await go(page, `/finance?tab=${tab}`);
    await wait(page, 800);
    show(`tab ${tab} overflow`, await overflow(page));
  }
  await go(page, '/finance?tab=cash');
  flush(log, 'tabs');
});
await step('readers: the users list kassa cell', async () => {
  await go(page, '/registry/users');
  await wait(page, 1500);
  show('users rows', (await page.locator('table tbody tr').allInnerTexts()).map(clean).slice(0, 4));
  show('users overflow', await overflow(page));
  await go(page, '/finance?tab=cash');
  flush(log, 'users');
});
await step('J1-2 «Bütün bağlar»: the total and one card per farm, no writes (J1-20)', async () => {
  await pickFarm(page, 'Bütün bağlar');
  await readers('all farms');
  show('all farms write buttons', [
    await page.getByRole('button', { name: 'Kassa əməliyyatı' }).count(),
    await page.getByRole('button', { name: 'Kassanı say' }).count(),
    await page.getByRole('button', { name: /ləğv et$/ }).count(),
  ]);
  flush(log, 'all farms');
});
await step('reload on Şamaxı', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  await page.reload();
  await wait(page, 2500);
  await readers('Şamaxı after reload');
  flush(log, 'reload');
});
await page.context().close();

for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
  await step(`J1-20 ${email}`, async () => {
    log = await openAs(email);
    await readers(email);
    show(`${email} write buttons`, [
      await page.getByRole('button', { name: 'Kassa əməliyyatı' }).count(),
      await page.getByRole('button', { name: 'Kassanı say' }).count(),
      await page.getByRole('button', { name: /ləğv et$/ }).count(),
    ]);
    flush(log, email);
    await page.context().close();
  });
}
await browser.close();
