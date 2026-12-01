// Group BW8h sub-slice BW8h6 (docs/inventory/drafts/bw8h-materials-tara.md H6-1 .. H6-18): every tara receipt kind and
// the count on the backend contract (`POST /v1/tara-moves/{ships,sales,returns,losses,transfers,purchases,counts}`;
// «qaldı» and both previews on pending routes). Measured on http://localhost:5173 (dev server: npx vite). The Sahib on
// Quba Bağı writes through the forms: a ship with a deposit, a return with a deposit paid back, a sale, a loss at the
// store and at a party, a transfer to Şamaxı, the inter-farm «Qaytar», a cash purchase, a credit purchase with a typed
// total, a purchase without the money record, «qaldı» without the income toggle, a party return into Şamaxı, an
// intended refusal (a loss dated before the type's latest move: 422 3.7.5-tara-backdate under «Tarix»), a store count
// and a party count. After the writes the readers: the balance block, the journal, the inter-farm block, «harada», the
// finance kassa (deposit rows), the Ziyan list, the «Yeni gəlir» tara lines, a reload, Şamaxı; then the Menecer (a ship
// without deposit, a purchase without money) and the read roles. After every step it prints the watched calls (method,
// path, body keys), the /v1 answers >= 400, the console errors, the toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8h6-app.mjs [width] > scripts/parity/s3-bw/out/bw8h6-app-<width>.txt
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
    const cancel = page.getByRole('dialog').getByRole('button', { name: 'İmtina' });
    if (await cancel.count()) await cancel.first().click().catch(() => {});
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

const WATCHED = /^\/v1\/(tara|tara-moves|tara-types)(\/|$)/;
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname) || r.method() === 'GET') return;
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) body = ` body {${Object.keys(json).toSorted().join(',')}}`;
    } catch {}
    log.calls.push(`${r.method()} ${url.pathname}${body}`);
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
const balanceBlock = () => section('Balans — kimdə nə var');
const journalBlock = () => section('Qəbz jurnalı');
const transferBlock = () => section('Bağlararası köçürmə');
const items = async (locator) => (await locator.getByRole('listitem').allInnerTexts()).map(clean);
const journalRows = async () => (await journalBlock().locator('tbody tr').allInnerTexts()).map(clean);
const readers = async (tag) => {
  show(`${tag} transfers`, (await transferBlock().count()) ? await items(transferBlock()) : 'none');
  show(`${tag} balance places`, (await balanceBlock().count()) ? await items(balanceBlock()) : 'none');
  show(`${tag} journal first rows`, (await journalRows()).slice(0, 6));
  show(`${tag} overflow`, await overflow(page));
};

const form = () => page.getByRole('dialog', { name: 'Tara qəbzi' });
const openReceipt = async (kind) => {
  await page.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await form().getByTestId('tara-balance').waitFor();
  if (kind) await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(page, 500);
};
const pick = async (label, option) => {
  await form().getByRole('combobox', { name: label }).click();
  await form().getByRole('option', { name: option, exact: true }).click();
  await wait(page, 600);
};
const fill = async (label, value) => {
  await form().getByRole(label === 'note' ? 'textbox' : 'spinbutton', { name: label === 'note' ? /^(Qeyd|İtki səbəbi)/ : label }).fill(value);
  await wait(page, 700);
};
const submit = async (tag) => {
  await wait(page, 600);
  const alert = form().locator('[role=alert]');
  show(`${tag} form alert`, (await alert.count()) ? clean(await alert.first().innerText()) : '');
  show(`${tag} form overflow`, await overflow(page));
  await form().getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(page, 1800);
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} form still open`, await form().count());
};

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
await openTaraTab();
await step('before', async () => {
  await readers('before');
  flush(log, 'before');
});
await step('H6-1, H6-10 «Göndərmə» 20 Plastik yeşik to Bakı, deposit 20 ₼', async () => {
  await openReceipt('gonder');
  await form().getByRole('combobox', { name: /^Tara növü/ }).selectOption('tt-f1-box');
  await fill(/^Say/, '20');
  await pick(/^Hara\b/, 'Bakı Marketləri ASC');
  await fill(/^Depozit/, '20');
  await pick(/^Qəbul edən/, 'Elşən Quliyev');
  await fill('note', 'avqust');
  await submit('ship');
  flush(log, 'ship');
});
await step('H6-2, H6-10 «Geri qayıtma» 10 from Bakı, 10 ₼ back', async () => {
  await openReceipt('qayit');
  await pick(/^Haradan/, 'Bakı Marketləri ASC');
  await fill(/^Say/, '10');
  await fill(/^Depozit qaytarıldı/, '10');
  await pick(/^Ödəyən/, 'Elşən Quliyev');
  await submit('return');
  flush(log, 'return');
});
await step('H6-3 «Satış» 5 to Bakı', async () => {
  await openReceipt('satis');
  await fill(/^Say/, '5');
  await pick(/^Hara\b/, 'Bakı Marketləri ASC');
  await submit('sale');
  flush(log, 'sale');
});
await step('H6-4 «İtki» 3 at the store, then 2 at Bakı', async () => {
  await openReceipt('itki');
  await pick(/^Haradan/, 'Quba Bağı');
  await fill(/^Say/, '3');
  await fill('note', 'qırıldı');
  await submit('loss store');
  await openReceipt('itki');
  await pick(/^Haradan/, 'Bakı Marketləri ASC');
  await fill(/^Say/, '2');
  await fill('note', 'itib');
  await submit('loss party');
  flush(log, 'loss');
});
await step('H6-13 intended refusal: a loss dated 2026-01-05 (before the type’s latest move)', async () => {
  await openReceipt('itki');
  await pick(/^Haradan/, 'Quba Bağı');
  await fill(/^Say/, '1');
  await fill('note', 'köhnə itki');
  await form().getByLabel(/^Tarix/).fill('2026-01-05');
  await submit('loss backdated');
  show('date field error', clean(await form().locator('p[role=alert]').first().innerText()));
  await form().getByRole('button', { name: 'İmtina' }).click();
  await wait(page, 400);
  flush(log, 'loss backdated');
});
await step('H6-5 «Köçürmə» 10 to Şamaxı', async () => {
  await openReceipt('kocur');
  await fill(/^Say/, '10');
  await pick(/^Hara\b/, 'Şamaxı Bağı');
  await submit('transfer');
  flush(log, 'transfer');
});
await step('H6-6 the inter-farm «Qaytar» (Bim from Şamaxı)', async () => {
  const row = transferBlock().getByRole('listitem').filter({ hasText: 'Bim' });
  await row.getByRole('button', { name: 'Qaytar' }).click();
  await form().getByTestId('tara-balance').waitFor();
  await submit('inter-farm return');
  flush(log, 'inter-farm return');
});
await step('H6-7 «Alış» 100 with money, Nağd', async () => {
  await openReceipt('alis');
  await fill(/^Say/, '100');
  await pick(/^Tapşırıq verən/, 'Elşən Quliyev');
  await pick(/^Ödəyən/, 'Rauf Hüseynov');
  await submit('purchase cash');
  flush(log, 'purchase cash');
});
await step('H6-7 «Alış» 1 on Nisyə, typed 4 ₼, supplier and due date', async () => {
  await openReceipt('alis');
  await fill(/^Say/, '1');
  await fill('Cəm məbləğ (₼)', '4');
  await pick(/^Təchizatçı/, 'Bakı Marketləri ASC');
  await form().getByRole('button', { name: 'Nisyə (veriləcək)' }).click();
  await form().getByLabel(/^Gözlənilən ödəniş tarixi/).fill('2026-12-20');
  await pick(/^Tapşırıq verən/, 'Elşən Quliyev');
  await submit('purchase credit');
  flush(log, 'purchase credit');
});
await step('H6-8 «Alış» 2 with the money switch off', async () => {
  await openReceipt('alis');
  await fill(/^Say/, '2');
  await form().getByRole('switch').click();
  await submit('purchase no money');
  flush(log, 'purchase no money');
});
await step('H6-9 «Onlarda qaldı» 1 at Bakı without the income toggle', async () => {
  await openReceipt('qaldi');
  await pick(/^Haradan/, 'Bakı Marketləri ASC');
  await fill(/^Say/, '1');
  await form().getByRole('switch').click();
  await submit('left');
  flush(log, 'left');
});
await step('H6-11 «Geri qayıtma» 2 from Bakı into Şamaxı', async () => {
  await openReceipt('qayit');
  await pick(/^Haradan/, 'Bakı Marketləri ASC');
  await pick(/^Hara\b/, 'Şamaxı Bağı');
  await fill(/^Say/, '2');
  await submit('return into Şamaxı');
  flush(log, 'return into Şamaxı');
});
const countForm = () => page.getByRole('dialog', { name: 'Tara sayımı' });
await step('H6-15 «Tara sayımı» at the Quba store: the system figure + 4', async () => {
  await page.getByRole('button', { name: 'Sayım' }).click();
  await countForm().getByTestId('tara-count-system').waitFor();
  await countForm().getByRole('combobox', { name: 'Tara növü' }).selectOption('tt-f1-box');
  await wait(page, 800);
  const system = clean(await countForm().getByTestId('tara-count-system').innerText());
  show('count system', system);
  await countForm().getByRole('spinbutton', { name: /^İndi neçə var/ }).fill(String(Number(system.split(' ')[0]) + 4));
  await wait(page, 900);
  show('count diff', clean(await countForm().getByTestId('tara-count-diff').innerText()));
  await countForm().getByRole('textbox', { name: /^Fərqin səbəbi/ }).fill('sayıldı');
  show('count overflow', await overflow(page));
  await countForm().getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1800);
  show('count toasts', await toasts(page));
  flush(log, 'count store');
});
await step('H6-15 «Tara sayımı» at Bakı: one short', async () => {
  await page.getByRole('button', { name: 'Sayım' }).click();
  await countForm().getByTestId('tara-count-system').waitFor();
  await countForm().getByRole('combobox', { name: 'Yer' }).selectOption({ label: 'Bakı Marketləri ASC' });
  await wait(page, 900);
  const system = clean(await countForm().getByTestId('tara-count-system').innerText());
  show('party count system', system);
  await countForm().getByRole('spinbutton', { name: /^İndi neçə var/ }).fill(String(Number(system.split(' ')[0]) - 1));
  await wait(page, 900);
  await countForm().getByRole('textbox', { name: /^Fərqin səbəbi/ }).fill('itib');
  await countForm().getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1800);
  show('party count toasts', await toasts(page));
  flush(log, 'count party');
});
await step('readers after the writes', async () => {
  await readers('after writes');
  const types = section(/^Tara növləri/);
  await types.getByRole('button', { name: /^Plastik yeşik/ }).first().click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 800);
  show('harada Plastik yeşik', await items(page.getByRole('dialog')));
  await page.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  flush(log, 'readers');
});
await step('reader: finance kassa deposit rows', async () => {
  await go(page, '/finance?tab=cash');
  await wait(page, 1500);
  const rows = (await page.locator('tr, li').filter({ hasText: 'Tara depoziti' }).allInnerTexts()).map(clean);
  show('kassa deposit rows', rows);
  show('kassa overflow', await overflow(page));
  flush(log, 'kassa');
});
await step('reader: finance Ziyan tara rows', async () => {
  await go(page, '/finance?tab=write-offs');
  await wait(page, 1500);
  const rows = (await page.locator('tr, li, article').filter({ hasText: /qırıldı|itib/ }).allInnerTexts()).map(clean);
  show('ziyan tara rows', rows.slice(0, 6));
  flush(log, 'ziyan');
});
await step('reader: finance Sərmayə rows of the purchases', async () => {
  await go(page, '/finance?tab=capex');
  await wait(page, 1500);
  const rows = (await page.locator('tr, li').filter({ hasText: /Tara alışı/ }).allInnerTexts()).map(clean);
  show('capex tara rows', rows.slice(0, 4));
  flush(log, 'capex');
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
await step('reload: the readers again', async () => {
  await go(page, '/materials');
  await page.reload();
  await wait(page, 2500);
  await openTaraTab();
  await readers('after reload');
  flush(log, 'reload');
});
await step('Şamaxı', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  await openTaraTab();
  await readers('Şamaxı');
  flush(log, 'Şamaxı');
});
await page.context().close();

await step('H6-18 Menecer: a ship without deposit, a purchase without money', async () => {
  log = await openAs('menecer@shoomla.az');
  await openTaraTab();
  await openReceipt('gonder');
  await fill(/^Say/, '1');
  await pick(/^Hara\b/, 'Bakı Marketləri ASC');
  show('menecer deposit field', await form().getByRole('spinbutton', { name: /^Depozit/ }).count());
  await submit('menecer ship');
  await openReceipt('alis');
  await fill(/^Say/, '1');
  show('menecer money switch', await form().getByRole('switch').count());
  await submit('menecer purchase');
  flush(log, 'menecer');
  await page.context().close();
});
for (const email of ['operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
  await step(`H6-18 ${email}`, async () => {
    log = await openAs(email);
    await openTaraTab();
    show(`${email} receipt / count buttons`, [
      await page.getByRole('button', { name: 'Yeni tara qəbzi' }).count(),
      await page.getByRole('button', { name: 'Sayım' }).count(),
    ]);
    show(`${email} journal first rows`, (await journalRows()).slice(0, 3));
    flush(log, email);
    await page.context().close();
  });
}
await browser.close();
