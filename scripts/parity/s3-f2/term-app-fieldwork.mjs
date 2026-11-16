// S3 F2c / F2d own live run (docs/inventory/drafts/fieldwork-term-plan-f2c.md, fieldwork-term-complete-f2d.md): the
// field-work plan drawer and complete dialog texts with the orchard term on the app (MSW mock), Quba (base «Kvartal /
// Seksiya»), Şamaxı («Parsel / Blok») and «Bütün bağlar» (sahib@ over Quba + Şamaxı, teskilat@ over Sezon Bağı + Böyük
// Bağ): text + box of each element, the 390 wrapping and horizontal overflow. A save is only sent when the mock refuses
// it (a bad row range); every dialog is closed with Escape / «Ləğv et». No fixed sleeps: waits are on elements,
// network idle and animation end.
// Usage: node scripts/parity/s3-f2/term-app-fieldwork.mjs <width> <f2c|f2d> > out/term-app-<slice>-<width>.txt
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const slice = process.argv[3] ?? 'f2c';
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

/** A fresh context with the farm selection preset (zustand persist key), logged in, on the journal. */
async function open(selection, email = 'sahib@shoomla.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((selection) => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
  }, selection);
  const page = await context.newPage();
  await page.goto(`${APP_URL}/field-work`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.getByRole('heading', { name: 'Sahə işləri jurnalı' }).waitFor();
  await page.waitForLoadState('networkidle');
  return page;
}
const settle = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished))).catch(() => {});

/** Text (placeholder / text), box and (for text, not inputs) the number of rendered lines. */
const textOf = (locator) =>
  locator.evaluate((e) => {
    const r = e.getBoundingClientRect();
    // Rendered lines of the text nodes only (an icon beside the text is not a line).
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    const tops = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) if (rect.width) tops.add(Math.round(rect.top));
    }
    const lines = tops.size;
    const text = (e.placeholder || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 320);
    return `${text} | ${Math.round(r.width)}x${Math.round(r.height)}${e.placeholder ? '' : ` | lines ${lines}`}`;
  });
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

// ---- F2c: the plan drawer ----

/** The parcel card of the drawer: its h3 holds the term (I-1) and the hint span (I-2). */
async function planTexts(page, tag, parcel, withSave) {
  await page.getByRole('button', { name: 'Yeni iş qeydi' }).click();
  const drawer = page.getByRole('dialog', { name: 'Yeni əməliyyat' });
  await drawer.waitFor();
  await page.waitForLoadState('networkidle');
  await settle(page);
  const card = drawer.locator('section').filter({ has: page.locator('h3', { hasText: /: əməliyyat \+ plan$/ }) });
  const heading = card.locator('h3');
  say(`${tag} I-1/I-2 heading`, await heading.evaluate((h) => {
    const r = h.getBoundingClientRect();
    const own = [...h.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    return `${own} + ${h.querySelector('span').textContent} | ${Math.round(r.width)}x${Math.round(r.height)}`;
  }));
  const picker = card.locator('input[role=combobox]').first();
  say(`${tag} I-3 picker label`, await picker.evaluate((e) => e.labels?.[0]?.textContent.trim()));
  say(`${tag} I-4 picker`, await textOf(picker));
  say(`${tag} I-5 remove`, await card.locator('button[aria-label][disabled]').first().getAttribute('aria-label'));
  const rows = card.locator('input[name$=".rows"]').first();
  say(`${tag} I-7 rows`, `${await textOf(rows)} | aria ${await rows.getAttribute('aria-label')}`);
  const add = card.locator(':scope > button');
  say(`${tag} I-8 add`, await textOf(add));
  // I-6: the variety list of a planted parcel.
  await picker.click();
  await card.getByRole('option', { name: parcel }).first().click();
  await page.waitForLoadState('networkidle');
  const sorts = card.getByRole('button', { name: /^Sort: / });
  if (await sorts.count()) {
    await sorts.click();
    say(`${tag} I-6 variety first`, await textOf(card.getByRole('button', { pressed: true }).first()));
    await card.getByRole('button', { name: 'Bağla', exact: true }).click();
  } else say(`${tag} I-6 variety first`, 'no planted variety on this parcel');
  // I-13: a reversed range, saved: the mock refuses `entries.0.rows` (nothing is written). Sezon Bağı has no task type
  // in the seed, so the teskilat@ run cannot save.
  if (withSave) {
    await card.locator('input[role=combobox]').nth(1).click();
    await card.getByRole('option').first().click();
    await rows.fill('10-5');
    await drawer.getByLabel('Səhər planı — nə görüləcək (təsvir)').first().fill('Tam sahə');
    const reason = drawer.getByPlaceholder('səbəb (ən azı 5 hərf)');
    if (await reason.count()) await reason.fill('günorta keçdi');
    await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
    const alert = card.getByRole('alert').first();
    await alert.waitFor({ timeout: 10_000 }).catch(() => {});
    say(`${tag} I-13 rows 10-5 after save`, (await alert.count()) ? await textOf(alert) : 'no line error');
  } else say(`${tag} I-13 rows 10-5 after save`, 'not run (no task type in this orchard)');
  // I-9 / I-10: a second line; the note waits for the preview share (money roles).
  await add.click();
  const note = card.locator('p', { hasText: /^Eyni briqada/ });
  await note.waitFor();
  await page.waitForLoadState('networkidle');
  await note.filter({ hasText: /≈/ }).waitFor({ timeout: 5_000 }).catch(() => {});
  say(`${tag} I-9/I-10 note`, await textOf(note.locator('span')));
  say(`${tag} overflowX`, await overflow(page));
  await drawer.getByRole('button', { name: 'Ləğv et' }).click();
  await drawer.waitFor({ state: 'detached' });
}

if (slice === 'f2c') {
  for (const [selection, tag, parcel, email, withSave] of [
    ['f1', 'Quba', /^Alma bağı · 1-ci kvartal/, 'sahib@shoomla.az', true],
    ['f2', 'Şamaxı', /^Üzüm bağı · 1-ci parsel/, 'sahib@shoomla.az', true],
    ['all', 'Bütün bağlar (sahib, Quba plan)', /^Alma bağı · 1-ci kvartal/, 'sahib@shoomla.az', true],
    ['all', 'Bütün bağlar (teskilat, first orchard)', /./, 'teskilat@shoomla.az', false],
  ]) {
    const page = await open(selection, email);
    await planTexts(page, tag, parcel, withSave);
    await page.context().close();
  }
}

// ---- F2d: the complete dialog and the entry detail water line ----

/** Back to a fresh journal (nothing was saved; the mock state of the page resets on reload). */
async function journal(page) {
  await page.goto(`${APP_URL}/field-work`);
  await page.getByRole('heading', { name: 'Sahə işləri jurnalı' }).waitFor();
  await page.waitForLoadState('networkidle');
}

async function openComplete(page, docNo) {
  await journal(page);
  await page.locator('tr', { hasText: docNo }).getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await dialog.waitFor();
  await page.waitForLoadState('networkidle');
  await settle(page);
  return dialog;
}

/** The first visible element with the text, its text, box and lines; `none` when it is not on the screen. */
async function dump(page, tag, root, shape) {
  const found = root.getByText(shape).first();
  await found.waitFor({ timeout: 8_000 }).catch(() => {});
  say(tag, (await found.count()) ? await textOf(found) : 'none');
}

/** No «kvartal» / «seksiya» word in the dialog's text, placeholders, titles, labels or options. */
const termScan = (dialog) =>
  dialog.evaluate((d) => {
    const attrs = [...d.querySelectorAll('[placeholder], [title], [aria-label]')].map(
      (e) => `${e.getAttribute('placeholder') ?? ''} ${e.getAttribute('title') ?? ''} ${e.getAttribute('aria-label') ?? ''}`,
    );
    const all = `${d.textContent} ${attrs.join(' ')}`;
    return all.match(/\S*(kvartal|seksiya)\S*/gi) ?? [];
  });

/** I-1 .. I-3, I-5 (and I-9 / I-10 when there): a measured row task. */
async function measured(page, tag, docNo) {
  const dialog = await openComplete(page, docNo);
  await dump(page, `${tag} ${docNo} I-10 re-entry`, dialog, /^SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI/);
  const full = dialog.getByRole('button', { name: /^Bütün .+ · \d+/ });
  say(`${tag} ${docNo} I-2 full`, `${await textOf(full)} | title ${await full.getAttribute('title')}`);
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('9999');
  await page.waitForLoadState('networkidle');
  await dump(page, `${tag} ${docNo} I-3 rows over`, dialog, /cərgə var — fakt/);
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  const capex = dialog.locator('label span', { hasText: /İşarəsizdirsə haqq/ }).first();
  say(`${tag} ${docNo} I-5 capex`, await textOf(capex));
  await dump(page, `${tag} ${docNo} I-9 fuel`, dialog, / · qalıq /);
  say(`${tag} ${docNo} term words in the dialog`, await termScan(dialog));
  say(`${tag} overflowX`, await overflow(page));
}

if (slice === 'f2d') {
  let page = await open('f1');
  await measured(page, 'Quba', 'Sİ-011');
  let dialog = await openComplete(page, 'Sİ-014');
  await dump(page, 'Quba Sİ-014 I-7 materials note', dialog, /^Sərf seçilmiş partiyadan/);
  await dump(page, 'Quba Sİ-014 I-17 dose note', dialog, /^Norma kataloqdakı/);
  say('Quba overflowX', await overflow(page));
  dialog = await openComplete(page, 'Sİ-016');
  const lake = dialog.getByLabel('Göl', { exact: true });
  await lake.locator('option', { hasText: / — / }).first().waitFor({ state: 'attached' });
  say('Quba Sİ-016 I-12 lake options', await lake.locator('option').allTextContents());
  const fert = dialog.getByRole('checkbox', { name: /^Suya gübrə \/ dərman qatılıb/ });
  say('Quba Sİ-016 I-8 fertigation sub', await textOf(dialog.locator('label span span', { hasText: /^İşarələnsə/ })));
  await fert.check();
  const quantity = dialog.getByLabel('Sərf miqdarı').first();
  await quantity.waitFor();
  await quantity.fill('12');
  await page.waitForLoadState('networkidle');
  await dump(page, 'Quba Sİ-016 I-14 dose fertigation', dialog, /^Fertiqasiya — çən yoxdur/);
  await dump(page, 'Quba Sİ-016 I-16 per-ha line', dialog, / ha — bütün /);
  await dump(page, 'Quba Sİ-016 I-7 materials note', dialog, /^Sərf seçilmiş partiyadan/);
  say('Quba overflowX', await overflow(page));
  dialog = await openComplete(page, 'Sİ-026');
  await dump(page, 'Quba Sİ-026 I-11 PHI', dialog, /^PHI XƏBƏRDARLIĞI/);
  dialog = await openComplete(page, 'Sİ-028');
  await dump(page, 'Quba Sİ-028 I-10 re-entry', dialog, /^SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI/);
  dialog = await openComplete(page, 'Sİ-015');
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('30');
  await dialog.getByLabel(/^Cərgələr/).first().fill('1-999');
  await page.waitForLoadState('networkidle');
  await dump(page, 'Quba Sİ-015 I-18 piece rows outside', dialog, /^Cərgələr: /);
  say('Quba overflowX', await overflow(page));
  await journal(page);
  await page.locator('tr', { hasText: 'Sİ-018' }).getByRole('button', { name: 'Sİ-018 — ətraflı bax' }).click();
  const detail = page.getByRole('dialog', { name: /Sİ-018/ });
  await detail.waitFor();
  await dump(page, 'Quba Sİ-018 I-13 detail water', detail, /^Su yazılmayıb/);
  say('Quba overflowX', await overflow(page));
  await page.context().close();

  page = await open('f2');
  await measured(page, 'Şamaxı', 'Sİ-013');
  await page.context().close();

  page = await open('all');
  await measured(page, 'Bütün bağlar (sahib)', 'Sİ-013');
  dialog = await openComplete(page, 'Sİ-011');
  const full = dialog.getByRole('button', { name: /^Bütün .+ · \d+/ });
  say('Bütün bağlar (sahib) Sİ-011 I-2 full', await textOf(full));
  await page.context().close();
}

await browser.close();
