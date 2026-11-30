// Group BW8h sub-slice BW8h2 (docs/inventory/drafts/bw8h-materials-tara.md H2-1 .. H2-18): the purchase drawer and the
// bulk price on the backend contract. Measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı:
// a cash purchase (Karbamid 50 kq × 1,20 ₼, Məsrəf, Nağd), a credit purchase with a beh (owner Q548 a: `advance` inside
// the purchase, no payment request), a «Köhnə qeyd»; the drawer's kassa line and «Xərc» from the pending preview; the
// bulk price (Karbamid MA-003 and Parsinka MA-004, the second used in a closed season: 422 R-07f, «Gecikmə səbəbi»,
// resend). The other readers of the same data: the Anbar lines of Karbamid, the finance «Məsrəf» / «Kassa» tabs, the
// field-work «Tamamla» batch picker. Then the Operator, the Viewer and the Mühasib (no «Alış», no «Toplu qiymət») and
// «Bütün bağlar». After every step it prints the purchase / price calls (method, path, body keys), the /v1 answers
// >= 400 and the console errors, the texts and overflow.
// Usage: node scripts/parity/s3-bw/bw8h2-app.mjs [width] > scripts/parity/s3-bw/out/bw8h2-app-<width>.txt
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

const WATCHED = /^\/v1\/(purchases|price-overrides|payments|materials\/batches)/;
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    const query = [...url.searchParams.entries()]
      .map(([key, value]) => (key === 'farmId' || key === 'unpriced' ? `${key}=${value}` : key))
      .join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        body = ` body {${Object.keys(json).toSorted().join(',')}}`;
        if (json.advance) body += ` advance {${Object.keys(json.advance).toSorted().join(',')}}`;
        if (json.items) body += ` items ${JSON.stringify(json.items)}`;
      }
    } catch {}
    log.calls.push(`${r.method()} ${url.pathname} ?${query}${body}`);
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
const openAs = async (email, path = '/materials') => {
  page = await openApp(browser, path, width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith(path)) await go(page, path);
  return log;
};

/** The opened lines of a material row of «Anbarda» (clicked at its start: at 390 the row buttons sit on its centre). */
const linesOf = async (name) => {
  const section = page.locator('section', { has: page.getByRole('heading', { name: 'Anbarda' }) });
  const button = section.getByRole('button', { name }).first();
  const atStart = { position: { x: 8, y: 8 } };
  await button.click(atStart);
  await wait(page, 400);
  const lines = await button
    .locator('xpath=../..')
    .evaluate((row) => [...row.children].slice(1).map((line) => line.innerText.replace(/\s+/g, ' ').trim()));
  await button.click(atStart);
  return lines.map(clean);
};

/** Opens «Alış» and fills Karbamid; `pay` is the «Ödəniş» option value. */
async function purchase(log, tag, { qty, price, pay, beh }) {
  await page.getByRole('button', { name: 'Alış' }).click();
  const drawer = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
  await drawer.waitFor();
  const pick = async (label, query, option) => {
    await drawer.getByRole('combobox', { name: label }).fill(query);
    await drawer.getByRole('option', { name: option }).click();
  };
  await wait(page, 800);
  show(`${tag} kassa line (open)`, clean(await drawer.getByText(/kassası · qalıq/).innerText()));
  await pick(/^Material/, 'karb', 'Karbamid');
  await drawer.getByLabel(/^Miqdar/).fill(qty);
  if (price) await drawer.getByLabel(/^Alış qiyməti/).fill(price);
  await drawer.getByLabel(/^Tip/).selectOption('EXPENSE');
  await drawer.getByLabel(/^Ödəniş/).selectOption(pay);
  if (pay !== 'RETRO') {
    await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
    if (pay === 'CREDIT') {
      await pick(/^Təchizatçı/, 'agro', 'AgroKimya MMC');
      if (beh) {
        await drawer.getByLabel(/^Beh/).fill(beh);
        await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
      }
    } else {
      await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    }
  }
  await wait(page, 1000);
  const cost = drawer.getByText('Xərc (miqdar × qiymət)').locator('xpath=..');
  show(`${tag} cost`, clean(await cost.innerText()));
  show(`${tag} kassa line`, clean(await drawer.getByText(/kassası · qalıq/).innerText()));
  show(`${tag} save enabled`, await drawer.getByRole('button', { name: 'Yadda saxla' }).isEnabled());
  show(`${tag} overflow`, await overflow(page));
  await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1500);
  show(`${tag} drawer open`, await drawer.isVisible());
  show(`${tag} toasts`, await toasts(page));
  flush(log, tag);
}

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
flush(log, 'open');

await step('H2-1 cash purchase', () => purchase(log, 'H2-1 cash', { qty: '50', price: '1,2', pay: 'CASH' }));
await step('H2-5 credit with beh', () =>
  purchase(log, 'H2-5 credit beh', { qty: '10', price: '1,2', pay: 'CREDIT', beh: '2' }),
);
await step('H2-3 retro', () => purchase(log, 'H2-3 retro', { qty: '5', pay: 'RETRO' }));
await step('Anbar Karbamid lines', async () => {
  await wait(page, 800);
  show('Karbamid lines', await linesOf(/^Karbamid/));
  flush(log, 'Anbar after purchases');
});

await step('H2-14 .. H2-16 bulk price', async () => {
  await page.getByRole('button', { name: 'Toplu qiymət ver' }).click();
  const dialog = page.getByRole('dialog', { name: /Toplu qiymət/ });
  await dialog.waitFor();
  await wait(page, 1200);
  show('H2-14 rows', (await dialog.getByRole('listitem').allInnerTexts()).map(clean));
  show('H2-14 overflow', await overflow(page));
  await dialog.getByLabel('Karbamid (MA-003) — qiymət, ₼').fill('1,2');
  await dialog.getByLabel('Parsinka (stolba) (MA-004) — qiymət, ₼').fill('7');
  await dialog.getByRole('button', { name: 'Qiymətləri yadda saxla' }).click();
  await wait(page, 1200);
  const reason = dialog.getByLabel(/^Gecikmə səbəbi/);
  show('H2-16 reason field', await reason.count());
  show('H2-16 reason hint', clean(await dialog.getByText(/bağlanmış mövsümdə/).innerText().catch(() => 'n/a')));
  show('H2-16 overflow', await overflow(page));
  flush(log, 'H2-16 first save');
  await reason.fill('qaimə gec gəldi');
  await dialog.getByRole('button', { name: 'Qiymətləri yadda saxla' }).click();
  await wait(page, 1500);
  show('H2-15 dialog open', await dialog.isVisible());
  show('H2-15 toasts', await toasts(page));
  flush(log, 'H2-15 resend');
  show('Karbamid lines after price', await linesOf(/^Karbamid/));
  show('Parsinka lines after price', await linesOf(/^Parsinka/));
});

await step('finance readers of the purchases', async () => {
  await go(page, '/finance?tab=opex');
  await wait(page, 1500);
  const opex = clean(await page.locator('main').innerText());
  show('finance opex MA- docs', [...new Set(opex.match(/MA-\d+/g) ?? [])]);
  await go(page, '/finance?tab=cash');
  await wait(page, 1500);
  const cash = clean(await page.locator('main').innerText());
  show('finance cash MA- / ÖD- docs', [...new Set(cash.match(/(MA|ÖD)-\d+/g) ?? [])]);
  show('finance overflow', await overflow(page));
  flush(log, 'finance readers');
});

await step('field-work «Tamamla» batch picker', async () => {
  await go(page, '/field-work');
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await wait(page, 1000);
  await page.locator('tr', { hasText: 'Sİ-014' }).getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: /Tamamla|tamamla/ });
  await dialog.waitFor();
  await wait(page, 1500);
  await dialog.getByLabel('Material seç', { exact: false }).first().click();
  await wait(page, 600);
  show('complete picker options', (await dialog.getByRole('option').allInnerTexts()).map(clean));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  flush(log, 'complete picker');
});

await step('H2-18 «Bütün bağlar»', async () => {
  await go(page, '/materials');
  await pickFarm(page, 'Bütün bağlar');
  show(
    'H2-18 all farms write buttons',
    await page.getByRole('button', { name: /^(Alış|Toplu qiymət ver)$/ }).count(),
  );
  flush(log, 'H2-18');
});
await page.context().close();

for (const email of ['operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
  await step(`H2-13 ${email}`, async () => {
    log = await openAs(email);
    await wait(page, 1500);
    show(
      `H2-13 ${email} write buttons`,
      await page.getByRole('button', { name: /^(Alış|Toplu qiymət ver)$/ }).count(),
    );
    show(`H2-13 ${email} overflow`, await overflow(page));
    flush(log, `H2-13 ${email}`);
    await page.context().close();
  });
}
await browser.close();
