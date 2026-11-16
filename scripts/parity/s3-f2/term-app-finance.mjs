// S3 F2e / F2f own live run (docs/inventory/drafts/materials-term-writeoff-f2e.md, finance-term-expense-f2f.md): the
// materials, Ziyan, Kassa, expense and capex texts with the orchard term on the app (MSW mock), Quba (base «Kvartal»),
// Şamaxı («Parsel») and «Bütün bağlar» (sahib@ over Quba + Şamaxı): text + box of each element, the 390 wrapping and
// horizontal overflow. The only save is one Ziyan record on Şamaxı (in the page's mock memory) to open its detail;
// every other dialog is closed with Escape / «İmtina». No fixed sleeps: waits are on elements, network idle and
// animation end.
// Usage: node scripts/parity/s3-f2/term-app-finance.mjs <width> <f2e|f2f> > out/term-app-<slice>-<width>.txt
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const slice = process.argv[3] ?? 'f2e';
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

/** A fresh context with the farm selection preset (zustand persist key), logged in, on `path`. */
async function open(selection, path, ready) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((selection) => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
  }, selection);
  const page = await context.newPage();
  await page.goto(APP_URL + path);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await ready(page).waitFor();
  await page.waitForLoadState('networkidle');
  return page;
}
/** A client-side route change keeps the page's mock memory (a reload would reset it). */
async function go(page, path, ready) {
  await page.evaluate((path) => {
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await ready(page).waitFor();
  await page.waitForLoadState('networkidle');
}
const settle = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished))).catch(() => {});

/** Text (placeholder / text), box and (for text, not inputs) the number of rendered lines. */
const textOf = (locator) =>
  locator.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    const tops = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) if (rect.width) tops.add(Math.round(rect.top));
    }
    const text = (e.placeholder || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 360);
    return `${text} | ${Math.round(r.width)}x${Math.round(r.height)}${e.placeholder ? '' : ` | lines ${tops.size}`}`;
  });
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
/** Every visible text of the page that still names a base or Şamaxı term, for the scan lines. */
const termWords = (root) =>
  root.evaluate((e) =>
    [...new Set(e.innerText.split('\n').filter((line) => /kvartal|seksiya|parsel|blok/i.test(line)))].slice(0, 30),
  );

// ---- F2e ----

const stockReady = (page) => page.getByText(/Anbara baxılarkən .+ səviyyəsi yetərlidir/);
async function stockTexts(page, tag, orphan) {
  say(`${tag} I-1 foot note`, await textOf(stockReady(page)));
  if (orphan) {
    const group = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Sahədə işlək' }) });
    await group.getByRole('button', { name: /^Anker/ }).click();
    const chip = group.getByText('silinmiş cərgəyə istinad');
    await chip.waitFor();
    say(`${tag} I-2 place tip (title)`, await chip.getAttribute('title'));
    await group.getByRole('button', { name: 'anbara qaytar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Anbara qaytarılsın?' });
    await dialog.waitFor();
    await settle(page);
    say(`${tag} I-3 return text`, await textOf(dialog.getByText(/istinadı təmizlənir/)));
    await dialog.getByRole('button', { name: 'İmtina' }).click();
    await dialog.waitFor({ state: 'detached' });
  }
  say(`${tag} overflowX`, await overflow(page));
}

async function parcelTexts(page, tag, parcelId, row, emptyRow) {
  await go(page, `/orchards/${parcelId}`, (p) => p.getByRole('button', { name: /^Sahədəki materiallar · \d+ qeyd$/ }));
  await page.getByRole('button', { name: /^Sahədəki materiallar · \d+ qeyd$/ }).click();
  const record = page.getByTestId('field-record').first();
  await record.waitFor();
  say(`${tag} I-4 field record`, await textOf(record.locator('div > div').nth(1)));
  await record.getByRole('button', { name: 'Yararsız' }).click();
  const dialog = page.getByRole('dialog', { name: 'Yararsız — ziyan, yoxsa maya?' });
  await dialog.waitFor();
  await settle(page);
  say(`${tag} I-5 Maya choice`, await textOf(dialog.getByRole('button', { name: /^Maya/ })));
  await dialog.getByRole('button', { name: 'İmtina' }).click();
  await dialog.waitFor({ state: 'detached' });
  say(`${tag} overflowX (detail)`, await overflow(page));

  await go(page, `/orchards/${parcelId}?row=${row}`, (p) => p.getByTestId('row-material').first());
  const card = page.getByTestId('row-card');
  say(`${tag} I-6 caption`, await textOf(card.getByTestId('row-materials').locator('p').first()));
  const line = card.getByTestId('row-material').first();
  say(`${tag} I-8 first line`, await textOf(line));
  say(`${tag} I-8 share cell`, await textOf(line.locator('span.tnum').last()));
  say(`${tag} I-9 info`, await textOf(card.getByTestId('row-materials-info')));
  say(`${tag} overflowX (row card)`, await overflow(page));

  if (emptyRow) {
    await go(page, emptyRow, (p) => p.getByTestId('row-materials-empty'));
    say(`${tag} I-7 none`, await textOf(page.getByTestId('row-materials-empty')));
  }
}

const ziyanReady = (page) => page.getByRole('button', { name: 'Yeni qeyd' });
async function openRecord(page) {
  await ziyanReady(page).click();
  const dialog = page.getByRole('dialog', { name: 'Ziyan qeydi' });
  await dialog.waitFor();
  await settle(page);
  return dialog;
}
async function ziyanFormTexts(page, tag) {
  const dialog = await openRecord(page);
  await dialog.getByRole('combobox', { name: /^Bağ/ }).selectOption({ label: 'Şamaxı Bağı' });
  await dialog.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
  const picker = dialog.getByRole('combobox', { name: /^Parsel/ });
  await picker.waitFor();
  await page.waitForLoadState('networkidle');
  say(`${tag} I-11 label`, await picker.evaluate((e) => e.labels?.[0]?.textContent.trim()));
  say(`${tag} I-12 placeholder`, await textOf(picker));
  await picker.click();
  const list = picker.locator('xpath=..').getByRole('option');
  await list.first().waitFor();
  say(`${tag} I-20 options`, await list.allTextContents());
  await list.filter({ hasText: 'Alma bağı · 2-ci parsel' }).click();
  const flow = dialog.getByText(/^Yadda saxlayanda yazdığınız miqdar SEÇİLƏN/);
  await flow.waitFor();
  await page.waitForLoadState('networkidle');
  say(`${tag} I-17 field flow`, await textOf(flow));
  const recent = dialog.getByText(/son 14 gün/).first();
  say(`${tag} I-13/I-14 recent`, (await recent.count()) ? await textOf(recent) : 'none shown');
  await picker.click();
  await list.filter({ hasText: 'Alma bağı · 1-ci parsel' }).click();
  const empty = dialog.getByText(/qeydli sahə materialı yoxdur/);
  await empty.waitFor();
  say(`${tag} I-16 field empty`, await textOf(empty));
  await dialog.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('INFRASTRUCTURE');
  const infra = dialog.getByText(/^İnfrastruktur — reyestrsiz/);
  say(`${tag} I-15 infra hint`, await textOf(infra));
  say(`${tag} term scan (dialog)`, await termWords(dialog));
  say(`${tag} overflowX`, await overflow(page));
  await dialog.getByRole('button', { name: 'İmtina' }).click();
  await dialog.waitFor({ state: 'detached' });
}
async function ziyanDetail(page, tag) {
  const dialog = await openRecord(page);
  await dialog.getByRole('combobox', { name: /^Bağ/ }).selectOption({ label: 'Şamaxı Bağı' });
  const picker = dialog.getByRole('combobox', { name: /^Parsel/ });
  await picker.click();
  await picker.locator('xpath=..').getByRole('option').filter({ hasText: 'Alma bağı · 2-ci parsel' }).click();
  await dialog.getByRole('textbox', { name: /^Nə zərər gördü/ }).fill('F2e canlı yoxlama');
  await dialog.getByRole('button', { name: 'Qeyd et' }).click();
  await dialog.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /^F2e canlı yoxlama.* — ətraflı$/ }).click();
  const detail = page.getByRole('dialog', { name: 'Ziyan qeydi — detal' });
  await detail.waitFor();
  await settle(page);
  say(`${tag} I-10 detail button`, await textOf(detail.getByRole('button', { name: /cərgə detalına keç$/ })));
  await detail.getByRole('button', { name: 'Bağla' }).click();
  await detail.waitFor({ state: 'detached' });
  // A Quba tree loss of the seed (Fuji on f1k1) in the same «Bütün bağlar» journal.
  const tree = page.getByRole('button', { name: /^Fuji — .* — ətraflı$/ }).first();
  if (await tree.count()) {
    await tree.click();
    await detail.waitFor();
    say(`${tag} I-10 Quba row detail button`, await textOf(detail.getByRole('button', { name: /cərgə detalına keç$/ })));
    await detail.getByRole('button', { name: 'Bağla' }).click();
    await detail.waitFor({ state: 'detached' });
  } else say(`${tag} I-10 Quba row`, 'not found');
}

async function cashOut(page, tag) {
  await page.getByRole('button', { name: 'Kassa əməliyyatı' }).click();
  const drawer = page.getByRole('dialog', { name: 'Kassa əməliyyatı' });
  await drawer.waitFor();
  await settle(page);
  await drawer.getByLabel('Əməliyyat növü').selectOption('CASH_OUT');
  say(`${tag} I-19 Məxaric desc`, await textOf(drawer.getByText(/^Kənara pul çıxışı/)));
  say(`${tag} overflowX`, await overflow(page));
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'detached' });
}

if (slice === 'f2e') {
  let page = await open('f1', '/materials', stockReady);
  await stockTexts(page, 'Quba', true);
  await parcelTexts(page, 'Quba f1k1', 'f1k1', 1, '/orchards/f1k2?row=3');
  await go(page, '/finance?tab=write-offs', ziyanReady);
  await ziyanFormTexts(page, 'Quba screen, Bağ = Şamaxı');
  await page.context().close();

  page = await open('f2', '/materials', stockReady);
  await stockTexts(page, 'Şamaxı', false);
  await parcelTexts(page, 'Şamaxı f2k4', 'f2k4', 13, '/orchards/f2k1?row=1');
  await go(page, '/finance?tab=cash', (p) => p.getByRole('button', { name: 'Kassa əməliyyatı' }));
  await cashOut(page, 'Şamaxı kassa');
  await page.context().close();

  page = await open('all', '/materials', stockReady);
  await stockTexts(page, 'Bütün bağlar', false);
  await go(page, '/finance?tab=write-offs', ziyanReady);
  await ziyanDetail(page, 'Bütün bağlar');
  await page.context().close();
}

// ---- F2f ----

const opexReady = (page) => page.getByRole('button', { name: 'Yeni məsrəf' });
async function openExpense(page, farm) {
  await opexReady(page).click();
  const drawer = page.getByRole('dialog', { name: 'Yeni məsrəf' });
  await drawer.waitFor();
  if (farm) await drawer.getByRole('combobox', { name: /^Bağ/ }).selectOption({ label: farm });
  await page.waitForLoadState('networkidle');
  await settle(page);
  return drawer;
}
const subtitleOf = (drawer) =>
  drawer.evaluate((e) => document.getElementById(e.getAttribute('aria-describedby'))?.textContent.trim());

async function expenseTexts(page, tag, farm, full) {
  const drawer = await openExpense(page, farm);
  say(`${tag} I-1 subtitle`, await subtitleOf(drawer));
  const scope = drawer.getByRole('button', { name: /üzrə bölgü$/ });
  say(`${tag} I-2 scope`, await textOf(scope));
  await scope.click();
  say(`${tag} I-3 scope note`, await textOf(drawer.getByText(/üzrə yazılan xərc sort mayasına gedir/)));
  if (!full) return drawer;
  // The term picker is the line's first combobox (the variety picker follows it).
  const box = drawer.getByRole('combobox', { name: /— sətir 1$/ }).first();
  say(`${tag} I-7 line aria`, await box.getAttribute('aria-label'));
  say(`${tag} I-4 placeholder`, await textOf(box));
  await box.click();
  const list = box.locator('xpath=..').getByRole('option');
  await list.first().waitFor();
  say(`${tag} I-15/I-16/I-18 options`, await list.allTextContents());
  await box.fill('zzzz');
  const none = box.locator('xpath=..').getByText(/^Uyğun .+ tapılmadı\.$/);
  say(`${tag} I-5 no match`, await textOf(none));
  await box.fill('');
  await list.filter({ hasText: /— .+: hamısı \(\d+\)$/ }).first().click();
  say(`${tag} I-6 group hint`, await textOf(drawer.getByText(/^Qrupdakı hər .+ üzrə —/)));
  say(`${tag} I-10 add line`, await textOf(drawer.getByRole('button', { name: /^\+ .+ əlavə et$/ })));
  await box.click();
  await list.filter({ hasText: /· 2-ci/ }).first().click();
  await drawer.getByRole('textbox', { name: 'Məbləğ — sətir 1' }).fill('300');
  await drawer.getByRole('textbox', { name: 'Cərgə — sətir 1' }).fill('1-999');
  const invalid = drawer.getByText(/^Cərgə intervalı xətalıdır/);
  await invalid.waitFor();
  say(`${tag} I-8 rows invalid`, await textOf(invalid));
  say(`${tag} term scan (drawer)`, await termWords(drawer));
  say(`${tag} overflowX`, await overflow(page));
  return drawer;
}

async function lotHint(page, tag) {
  const drawer = await openExpense(page);
  await drawer.getByRole('combobox', { name: /^Lota bağla/ }).selectOption('lot-002');
  const hint = drawer.getByText(/^Bu xərc LOTUN tam mayasına düşür/);
  await hint.waitFor();
  say(`${tag} I-13 lot hint`, await textOf(hint));
}

async function shipHint(page, tag) {
  await page.getByRole('button', { name: 'GS-003 — partiya kartını aç' }).click();
  const card = page.getByRole('dialog', { name: /^GS-003 · / });
  await card.waitFor();
  await card.getByRole('button', { name: '+ Xərc əlavə et' }).click();
  const drawer = page.getByRole('dialog', { name: 'Yeni məsrəf' });
  await drawer.waitFor();
  await page.waitForLoadState('networkidle');
  const hint = drawer.getByText(/^Bu xərc yükün partiya kartına/);
  await hint.waitFor();
  say(`${tag} I-12 shipment hint`, await textOf(hint));
  say(`${tag} overflowX`, await overflow(page));
}

async function capexTexts(page, tag, farm) {
  await page.getByRole('button', { name: 'Sərmayə əlavə et' }).click();
  const drawer = page.getByRole('dialog', { name: 'Yeni sərmayə' });
  await drawer.waitFor();
  await drawer.getByRole('combobox', { name: /^Bağ/ }).selectOption({ label: farm });
  await page.waitForLoadState('networkidle');
  await settle(page);
  const object = drawer.getByRole('combobox', { name: /^Obyekt/ });
  say(`${tag} I-14 object placeholder`, await textOf(object));
  await object.click();
  const list = object.locator('xpath=..').getByRole('option');
  await list.first().waitFor();
  say(`${tag} I-15/I-16/I-18 options`, await list.allTextContents());
  await page.keyboard.press('Escape');
  say(`${tag} I-17 note placeholder`, await textOf(drawer.getByPlaceholder(/^məs\. 3 270 ağac/)));
  say(`${tag} term scan (drawer)`, await termWords(drawer));
  say(`${tag} overflowX`, await overflow(page));
}

if (slice === 'f2f') {
  const opex = '/finance?tab=opex';
  let page = await open('f1', opex, opexReady);
  await expenseTexts(page, 'Quba, Bağ = Quba', null, true);
  await page.context().close();

  page = await open('f1', opex, opexReady);
  await expenseTexts(page, 'Quba screen, Bağ = Şamaxı', 'Şamaxı Bağı', true);
  await page.context().close();

  page = await open('f1', opex, opexReady);
  await lotHint(page, 'Quba');
  await page.context().close();

  page = await open('all', opex, opexReady);
  await expenseTexts(page, 'Bütün bağlar, Bağ = Şamaxı', 'Şamaxı Bağı', false);
  await page.context().close();

  page = await open('all', '/finance?tab=shipments', (p) => p.getByRole('button', { name: 'GS-003 — partiya kartını aç' }));
  await shipHint(page, 'Bütün bağlar GS-003 (Şamaxı)');
  await page.context().close();

  const capex = '/finance?tab=capex';
  const capexReady = (p) => p.getByRole('button', { name: 'Sərmayə əlavə et' });
  page = await open('f1', capex, capexReady);
  await capexTexts(page, 'Quba screen, Sərmayə Bağ = Quba Bağı', 'Quba Bağı');
  await page.context().close();
  page = await open('f1', capex, capexReady);
  await capexTexts(page, 'Quba screen, Sərmayə Bağ = Şamaxı', 'Şamaxı Bağı');
  await page.context().close();
}

await browser.close();
