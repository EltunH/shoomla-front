// S3 F2a / F2b own live run (docs/inventory/drafts/plantings-term-list-f2a.md, plantings-term-drawer-f2b.md): the
// «Əkmələr» texts with the orchard term on the app (MSW mock), Quba (base «Kvartal / Seksiya»), Şamaxı («Parsel /
// Blok») and «Bütün bağlar» (sahib@ over Quba + Şamaxı, teskilat@ over Sezon Bağı + Böyük Bağ): text + box of each
// element, the 390 wrapping of the panel's back button beside the title, and horizontal overflow. Nothing is saved:
// every dialog is closed with Escape. No fixed sleeps: waits are on elements, network idle and animation end.
// Usage: node scripts/parity/s3-f2/term-app-plantings.mjs <width> <f2a|f2b> > out/term-app-<slice>-<width>.txt
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const slice = process.argv[3] ?? 'f2a';
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

/** A fresh context with the farm selection preset (zustand persist key), logged in, on `path`. */
async function open(selection, path, email = 'sahib@shoomla.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((selection) => {
    localStorage.setItem(
      'shoomla.farm-scope',
      JSON.stringify({ state: { selection }, version: 1 }),
    );
  }, selection);
  const page = await context.newPage();
  await page.goto(APP_URL + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.getByRole('heading', { level: 2, name: /siyahısı$/ }).waitFor();
  await page.waitForLoadState('networkidle');
  return page;
}
const settle = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished))).catch(() => {});

/** Text (placeholder / aria-label / text) and box of the first visible match. */
const box = (page, selector, root = 'body') =>
  page.evaluate(
    ([selector, root]) => {
      const scope = document.querySelector(root) ?? document.body;
      const e = [...scope.querySelectorAll(selector)].find((x) => x.offsetParent || x.getClientRects().length);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const text = e.placeholder || e.textContent.replace(/\s+/g, ' ').trim();
      return `${text.slice(0, 260)} | ${Math.round(r.width)}x${Math.round(r.height)}`;
    },
    [selector, root],
  );
/** Text, box and (for text, not inputs) the number of rendered lines. */
const textOf = (locator) =>
  locator.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(e);
    const lines = new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
    const text = (e.placeholder || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 260);
    return `${text} | ${Math.round(r.width)}x${Math.round(r.height)}${e.placeholder ? '' : ` | lines ${lines}`}`;
  });
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

async function listTexts(page, tag) {
  say(`${tag} top search`, await box(page, 'header input[type=search]'));
  const area = page.getByRole('group', { name: 'Əkili sahə' });
  await area.locator(':scope > div').nth(2).filter({ hasText: /\S/ }).waitFor();
  say(`${tag} KPI area sub`, await textOf(area.locator(':scope > div').nth(2)));
  say(`${tag} list title`, await textOf(page.getByRole('heading', { level: 2, name: /siyahısı$/ })));
  const search = page.locator('main label input[type=text]').first();
  say(`${tag} list search`, await textOf(search));
  say(`${tag} list search label`, await search.evaluate((e) => e.closest('label').querySelector('.sr-only').textContent));
  // The first row of each group: in «Bütün bağlar» each orchard's rows carry its own term (owner Q146 c).
  say(`${tag} first row per group`, await page.evaluate(() =>
    [...document.querySelectorAll('main section[aria-label]')].map((s) => `${s.getAttribute('aria-label')} / ${s.querySelector('li > div > button')?.textContent}`).filter((x) => !x.endsWith('/ undefined')),
  ));
  await search.fill('zzz');
  const empty = page.getByText(/tapılmadı\.$/);
  await empty.waitFor();
  say(`${tag} empty`, await textOf(empty));
  await search.fill('');
  say(`${tag} overflowX`, await overflow(page));
}

async function panelTexts(page, tag, title) {
  const panel = page.getByRole('region', { name: title });
  await panel.waitFor();
  await settle(page);
  say(`${tag} panel title`, await textOf(panel.getByRole('heading', { level: 2 })));
  const back = panel.getByRole('button', { name: /^‹ / });
  say(`${tag} panel back`, (await back.isVisible()) ? await textOf(back) : 'hidden (desktop)');
  const add = panel.getByRole('button', { name: /^\+ / });
  say(`${tag} panel add`, (await add.count()) ? await textOf(add) : 'none');
  const cards = panel.getByRole('button', { expanded: false });
  for (let left = await cards.count(); left > 0; left -= 1) {
    await cards.first().click();
  }
  await settle(page);
  say(`${tag} card section fields`, await panel.evaluate((e) =>
    [...e.querySelectorAll('dl > div')]
      .map((d) => `${d.querySelector('dt').textContent}: ${d.querySelector('dd').textContent}`)
      .filter((x) => /Yalnız|only/.test(x)),
  ));
  say(`${tag} overflowX`, await overflow(page));
  return panel;
}

async function deleteBlock(page, tag, panel, variety) {
  const card = panel.locator('li').filter({ has: page.getByRole('button', { name: new RegExp(variety) }) }).first();
  await card.getByRole('button', { name: 'Sil', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Əkməni sil?' });
  await dialog.waitFor();
  await page.waitForLoadState('networkidle');
  const block = dialog.getByText(/iş qeydi var/);
  say(`${tag} delete block (${variety})`, (await block.count()) ? await textOf(block) : 'no block (no later work entry)');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
}

async function closeCheck(page, tag) {
  await page.getByRole('button', { name: 'İdarə et ›' }).click();
  const seasons = page.getByRole('region', { name: 'Sezonlar' });
  const buttons = seasons.getByRole('button', { name: 'Sezonu bağla' });
  await buttons.first().click();
  const dialog = page.getByRole('dialog', { name: /sezonu bağla$/ });
  await dialog.waitFor();
  await dialog.getByRole('listitem').first().waitFor();
  await page.waitForLoadState('networkidle');
  say(`${tag} close check 1 (${await dialog.getByRole('heading').first().textContent()})`, await textOf(dialog.getByRole('listitem').first()));
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
}

if (slice === 'f2a') {
  let page = await open('f1', '/plantings');
  await listTexts(page, 'Quba');
  await page.goto(`${APP_URL}/plantings?parcel=f1k4`);
  const quba = await panelTexts(page, 'Quba', 'Şaftalı · 1-ci kvartal');
  await deleteBlock(page, 'Quba', quba, 'Cresthaven');
  await page.goto(`${APP_URL}/plantings`);
  await closeCheck(page, 'Quba');
  await page.context().close();

  page = await open('f2', '/plantings');
  await listTexts(page, 'Şamaxı');
  await page.goto(`${APP_URL}/plantings?parcel=f2k3`);
  const shamakhi = await panelTexts(page, 'Şamaxı', 'Alma · 1-ci parsel');
  await deleteBlock(page, 'Şamaxı', shamakhi, 'Golden');
  await page.goto(`${APP_URL}/plantings?parcel=f2k1`);
  const uzum = await panelTexts(page, 'Şamaxı f2k1', 'Üzüm · 1-ci parsel');
  await deleteBlock(page, 'Şamaxı f2k1', uzum, 'Mədrəsə');
  await page.goto(`${APP_URL}/plantings`);
  await closeCheck(page, 'Şamaxı');
  await page.context().close();

  page = await open('all', '/plantings');
  await listTexts(page, 'Bütün bağlar (sahib)');
  await page.goto(`${APP_URL}/plantings?farm=f2&parcel=f2k3`);
  await panelTexts(page, 'Bütün bağlar (sahib) Şamaxı', 'Alma · 1-ci parsel');
  await page.context().close();

  page = await open('all', '/plantings', 'teskilat@shoomla.az');
  await listTexts(page, 'Bütün bağlar (teskilat)');
  await page.context().close();
}

const label = (text) => new RegExp(`^${text}\\s*\\*?$`);

/** The new planting drawer from the header (F2b I-1 .. I-7), on the parcel it opens with or `parcel`. */
async function drawerTexts(page, tag, term, parcel) {
  const drawer = page.getByRole('dialog', { name: 'Yeni əkmə' });
  await drawer.waitFor();
  const picker = drawer.getByLabel(label(term));
  await picker.waitFor();
  if (parcel) {
    await picker.click();
    await drawer.getByRole('option', { name: parcel }).click();
  }
  await page.waitForLoadState('networkidle');
  await settle(page);
  say(`${tag} drawer parcel`, `${term} | ${await picker.inputValue()} | placeholder ${await picker.getAttribute('placeholder')}`);
  const hint = drawer.getByText(/^Adi hal/);
  say(`${tag} drawer scope hint`, (await hint.count()) ? await textOf(hint) : 'none (no sections)');
  const scope = drawer.getByLabel(/^Hara əkilib/);
  say(`${tag} drawer scope options`, (await scope.count()) ? await scope.locator('option').allTextContents() : []);
  say(`${tag} drawer ranges legend`, await textOf(drawer.locator('fieldset legend span').first()));
  say(`${tag} drawer geometry caption`, await textOf(drawer.getByText(/ qeydindən — /)));
  say(`${tag} drawer calc suffix`, await textOf(drawer.getByRole('region', { name: 'Canlı hesablama' }).locator('h3 span')));
  say(`${tag} overflowX`, await overflow(page));
  return drawer;
}

/** Banners for a typed form (F2b I-8, I-11 .. I-14): parcel, variety, scope, rows, trees a row. */
async function bannerTexts(page, tag, drawer, { term, parcel, variety, scope, from, to, perRow }) {
  const picker = drawer.getByLabel(label(term));
  await picker.click();
  await drawer.getByRole('option', { name: parcel }).click();
  await page.waitForLoadState('networkidle');
  if (variety) {
    // «custom» = «Digər sort…» with a typed name (Şamaxı's Üzüm has one active sort only).
    await drawer.getByLabel(label('Sort')).click();
    await drawer.getByRole('option', { name: variety === 'custom' ? 'Digər sort…' : variety, exact: true }).click();
    if (variety === 'custom') await drawer.getByPlaceholder(/^Sortun adını yazın/).fill('Sınaq sortu');
  }
  if (scope) await drawer.getByLabel(/^Hara əkilib/).selectOption(scope);
  await drawer.getByLabel('başlanğıc').first().fill(from);
  await drawer.getByLabel('son').first().fill(to);
  if (perRow) await drawer.getByLabel('ağac/cərgə').first().fill(perRow);
  await page.waitForLoadState('networkidle');
  await drawer.getByRole('note').first().waitFor({ timeout: 10_000 }).catch(() => {});
  const notes = await drawer.getByRole('note').all();
  say(`${tag} banners (${parcel}, ${variety ?? 'base'}, scope ${scope ?? 'whole'}, ${from}-${to}${perRow ? ` x${perRow}` : ''})`,
    // One banner can hold several paragraphs: joined with a space, as read.
    await Promise.all(
      notes.map((note) =>
        note.evaluate((e) => {
          const r = e.getBoundingClientRect();
          const text = [...e.querySelectorAll('p')]
            .map((p) => p.textContent.replace(/\s+/g, ' ').trim())
            .join(' ');
          return `${text} | ${Math.round(r.width)}x${Math.round(r.height)}`;
        }),
      ),
    ),
  );
}

async function closeDrawer(page, drawer) {
  await drawer.getByRole('button', { name: 'Ləğv et' }).click();
  await drawer.waitFor({ state: 'detached' });
}

async function lossTexts(page, tag, parcelId, title, variety) {
  await page.goto(`${APP_URL}/plantings?parcel=${parcelId}`);
  const panel = page.getByRole('region', { name: title });
  await panel.waitFor();
  await panel.getByRole('button', { name: new RegExp(variety) }).first().click();
  await panel.getByRole('button', { name: 'İtki / köçür' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
  await dialog.waitFor();
  await page.waitForLoadState('networkidle');
  await settle(page);
  say(`${tag} loss context`, await dialog.evaluate((d) =>
    [...d.querySelectorAll('dt')].slice(0, 2).map((dt) => `${dt.textContent} (shown ${getComputedStyle(dt).textTransform === 'uppercase' ? dt.textContent.toLocaleUpperCase('az') : dt.textContent}): ${dt.nextElementSibling?.textContent}`),
  ));
  await dialog.getByRole('button', { name: 'Başqa yerə köçürmə' }).click();
  const target = dialog.getByLabel(/^Hara — /);
  say(`${tag} move target label`, await target.evaluate((e) => e.labels?.[0]?.textContent.trim()));
  say(`${tag} move target options`, (await target.locator('option').allTextContents()).slice(0, 3));
  say(`${tag} move info`, await textOf(dialog.getByText(/^Köçürmə ziyan deyil/)));
  const options = await target.locator('option').allTextContents();
  await target.selectOption({ label: options[1] });
  await dialog.getByLabel(/^Yeni yerdə cərgə/).fill('999');
  say(`${tag} move rows bad`, await textOf(dialog.getByRole('alert').filter({ hasText: /Cərgə nömrəsi/ })));
  say(`${tag} move target hint`, await textOf(dialog.getByText(/^Yeni yer:/)));
  say(`${tag} overflowX`, await overflow(page));
  await dialog.getByRole('button', { name: 'İmtina' }).click();
  await dialog.waitFor({ state: 'detached' });
}

if (slice === 'f2b') {
  for (const [selection, tag, term, parcel] of [
    ['f1', 'Quba', 'Kvartal', null],
    ['f2', 'Şamaxı', 'Parsel', 'Üzüm bağı · 1-ci parsel'],
  ]) {
    const page = await open(selection, '/plantings');
    await page.getByRole('button', { name: 'Yeni əkmə' }).click();
    const drawer = await drawerTexts(page, tag, term, parcel);
    if (selection === 'f1') {
      // Base wording of the banners Şamaxı cannot reach: «same» on rows whose trees are all lost (replant path).
      await bannerTexts(page, tag, drawer, { term, parcel: 'Alma bağı · 1-ci kvartal', variety: 'Fuji', from: '60', to: '61' });
      // «Bağ» Quba → Şamaxı: the labels follow (gate G-4).
      await drawer.getByLabel(label('Bağ')).selectOption({ label: 'Şamaxı Bağı' });
      await drawer.getByLabel(label('Parsel')).waitFor();
      await drawerTexts(page, 'Quba → Şamaxı', 'Parsel', null);
      await bannerTexts(page, 'Quba → Şamaxı', drawer, { term: 'Parsel', parcel: 'Alma bağı · 1-ci parsel', scope: '1', from: '1', to: '2' });
    } else {
      await bannerTexts(page, tag, drawer, { term, parcel: 'Alma bağı · 1-ci parsel', scope: '1', from: '1', to: '2' });
      await bannerTexts(page, tag, drawer, { term, parcel: 'Alma bağı · 2-ci parsel', scope: '2', from: '9', to: '13' });
      await bannerTexts(page, tag, drawer, { term, parcel: 'Üzüm bağı · 1-ci parsel', variety: 'custom', scope: '1', from: '1', to: '5' });
      await bannerTexts(page, tag, drawer, { term, parcel: 'Üzüm bağı · 1-ci parsel', variety: 'custom', from: '1', to: '5', perRow: '3' });
    }
    await closeDrawer(page, drawer);
    if (selection === 'f1') await lossTexts(page, tag, 'f1k1', 'Alma · 1-ci kvartal', 'Fuji');
    else await lossTexts(page, tag, 'f2k3', 'Alma · 1-ci parsel', 'Golden');
    await page.context().close();
  }
}

await browser.close();
