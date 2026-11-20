// Group BW8c sub-slice BW8c2 (docs/inventory/drafts/bw8c-parties-employees.md C2-1 .. C2-16): the party import and the
// opening balances on the backend contract, measured on http://localhost:5173 (dev server: npx vite). One page for the
// Sahib (the MSW database lives in the page): «Təchizatçılar» import of the owner's file (dry run, write), a customer
// import with a broken row and a repeated name, «Torpaq sahibləri» import; Maliyyə «Kassa»: «+ İlkin qalıq» from Alacaq
// (a RECEIVABLE with a note, the list, a cancel) and from Verəcək (a PAYABLE without a note); the parties lists and the
// income drawer's customer picker after the import. Prints every /v1/imports and /v1/finance/opening-balances request
// (query or body keys), every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8c2-app.mjs [width] > scripts/parity/s3-bw/out/bw8c2-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const overflow = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const scrollers = d
      ? [d, ...d.querySelectorAll('*')].filter(
          (e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible',
        )
      : [];
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      dialogScrollX: scrollers.map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`),
    };
  });
/** Client-side navigation (a reload would reseed the mock database). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1400);
};
const preview = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('[aria-label="Önizləmə"]');
    return list ? [...list.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' ')) : null;
  });
const dialogLines = (p) =>
  p.getByRole('dialog').last().innerText().then((x) => x.split('\n').filter(Boolean));

const page = await openApp(browser, '/registry/suppliers', width, 900, 'sahib@shoomla.az');
const bad = [];
const sent = [];
page.on('request', (r) => {
  const url = new URL(r.url());
  if (!/^\/v1\/(imports\/parties|finance\/opening-balances|parties\/opening-balances)/.test(url.pathname)) return;
  if (r.method() === 'GET') {
    sent.push(`GET ${url.pathname} ${[...url.searchParams.keys()].toSorted().join(',')} ${url.search}`);
    return;
  }
  let body = null;
  try {
    body = r.postDataJSON();
  } catch {}
  const extra =
    body && 'csv' in body ? ` partyType=${body.partyType} dryRun=${body.dryRun} csv=${JSON.stringify(body.csv)}` : '';
  sent.push(`${r.method()} ${url.pathname} keys=${Object.keys(body ?? {}).toSorted().join(',')}${extra}`);
});
page.on('response', async (r) => {
  if (r.url().includes('/v1/') && r.status() >= 400) {
    let body = '';
    try {
      body = (await r.text()).slice(0, 200);
    } catch {}
    bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${body}`);
  }
});
page.on('console', (m) => {
  if (m.type() === 'error') bad.push(`console: ${m.text().slice(0, 200)}`);
});

await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 900);
console.log(`== width ${width} ==`);

const OWNER_SUPPLIERS =
  'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd\nAqroKimya Servis MMC;Gübrə-dərman;050 123 45 67;Bakı, Nizami küç. 12;1401234567;əsas dərman təchizatçısı\nQuba Ting Bazası;Ting;055 987 65 43;Quba rayonu;;';

const runImport = async (tag, text, write) => {
  await page.getByRole('button', { name: 'İmport' }).click();
  await wait(page, 700);
  const dialog = page.getByRole('dialog').last();
  await dialog.getByRole('textbox').fill(text);
  await wait(page, 1500);
  show(`${tag} dialog`, await dialogLines(page));
  show(`${tag} preview`, await preview(page));
  show(`${tag} overflow`, await overflow(page));
  const save = dialog.getByRole('button', { name: /^Yaz — / });
  show(`${tag} save`, { text: await save.innerText(), enabled: await save.isEnabled() });
  if (write && (await save.isEnabled())) {
    await save.click();
    await wait(page, 1500);
    show(`${tag} toasts`, await toasts(page));
  } else {
    await dialog.getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 500);
  }
  show(`${tag} requests`, sent.splice(0));
};

await step('C2-1 / C2-6 suppliers owner file', () => runImport('C2-1', OWNER_SUPPLIERS, true));
show('suppliers after import', await page.getByRole('main').innerText().then((x) => x.split('\n').filter((l) => /Servis|Ting/.test(l))));

await go(page, '/registry/customers');
await step('C2-4 / C2-7 / C2-9 customers: broken row, repeated name, «Növ»', () =>
  runImport('C2-4', 'Ad;Növ;Telefon\nCanlı Alıcı;hüquqi;050 1\n;Fiziki;050 2\nYanlış Növlü;Topdan;', false),
);
await step('C2-7 repeated + existing, written', () =>
  runImport('C2-7', 'Ad;Növ\nCanlı Alıcı;Hüquqi\ncanlı alıcı;\nBakı Marketləri ASC;', true),
);

await go(page, '/registry/landowners');
await step('C2-8 landowners', () => runImport('C2-8', 'Ad;Telefon;Ünvan\nCanlı Sahib;050 222 33 44;Quba', true));

// Opening balances.
await go(page, '/finance?tab=cash');
await wait(page, 800);
const openOpening = async (card) => {
  await page.getByRole('button', { name: new RegExp(`^${card}`) }).first().click();
  await wait(page, 900);
  await page.getByRole('button', { name: '+ İlkin qalıq' }).click();
  await wait(page, 1200);
  return page.getByRole('dialog').last();
};
await step('C2-11 / C2-13 receivable with a note', async () => {
  const dialog = await openOpening('Alacaq — kənar');
  show('C2-11 dialog', await dialogLines(page));
  await dialog.getByRole('combobox').selectOption({ label: 'Aaf Meyvə MMC' });
  await dialog.getByLabel('Məbləğ (₼)', { exact: false }).fill('500');
  await dialog.getByLabel('Qeyd', { exact: false }).fill('köhnə borc');
  await dialog.getByRole('button', { name: 'Yaz', exact: true }).click();
  await wait(page, 1500);
  show('C2-13 toasts', await toasts(page));
  show('C2-13 dialog', await dialogLines(page));
  show('C2-13 overflow', await overflow(page));
  await step('C2-16 cancel', async () => {
    await dialog.getByRole('button', { name: 'Ləğv', exact: true }).first().click();
    await wait(page, 500);
    show('C2-16 cancel view', await dialogLines(page));
    await dialog.getByLabel('Səbəb', { exact: false }).fill('səhv');
    await dialog.getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 1500);
    show('C2-16 toasts', await toasts(page));
    show('C2-16 dialog', await dialogLines(page));
  });
  await dialog.getByRole('button', { name: 'Bağla' }).last().click();
  await wait(page, 700);
  show('C2-13 requests', sent.splice(0));
});
await step('C2-13 payable without a note', async () => {
  const dialog = await openOpening('Verəcək — kənar');
  await dialog.getByRole('combobox').selectOption({ label: 'AgroKimya MMC' });
  await dialog.getByLabel('Məbləğ (₼)', { exact: false }).fill('20');
  await dialog.getByRole('button', { name: 'Yaz', exact: true }).click();
  await wait(page, 1500);
  show('payable toasts', await toasts(page));
  show('payable dialog', await dialogLines(page));
  show('payable overflow', await overflow(page));
  await dialog.getByRole('button', { name: 'Bağla' }).last().click();
  await wait(page, 700);
  show('payable requests', sent.splice(0));
});
show('page overflow', await overflow(page));
show('BAD (>=400, console errors)', bad);
await browser.close();
