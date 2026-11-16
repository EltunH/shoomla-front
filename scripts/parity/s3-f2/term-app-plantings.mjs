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

await browser.close();
