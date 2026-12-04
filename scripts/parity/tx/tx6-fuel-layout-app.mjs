// Group TX slice TX6: the builder's own live run of the «Yanacaq» tab on the app (docs/inventory/drafts/tx6-fuel-layout.md,
// measured like tx6-fuel-layout-proto.mjs L1 .. L4). ONE login, in-app navigation only (a reload ends a real-backend
// session, BR-02); read-only (TX6 writes nothing). Every /v1/fuel* answer and contract (Zod) error is printed.
// Usage: node scripts/parity/tx/tx6-fuel-layout-app.mjs [appUrl] [width] [email] > out/tx6-app-<mock|real>-<who>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const reads = [];
const bad = [];
page.on('response', (r) => {
  const u = new URL(r.url());
  if (/^\/v1\/(fuel|machines|parties|employees|work-entries|parcels)/.test(u.pathname))
    reads.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
});
page.on('console', (m) => {
  if (m.type() === 'error' || /contract/.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 240));
});
const box = async (locator) => {
  const b = await locator.boundingBox();
  return b ? `${Math.round(b.width)}x${Math.round(b.height)}` : 'none';
};
const style = (locator, keys) =>
  locator.evaluate((e, k) => {
    const s = getComputedStyle(e);
    return k.map((key) => `${key} ${s[key]}`).join('; ');
  }, keys);

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
await step('nav', async () => {
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: 'Texnika' }).first().click();
  await page.getByRole('tab', { name: 'Yanacaq' }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1200);
});
await step('L1 page', async () => {
  show('docW', await page.evaluate(() => document.documentElement.scrollWidth));
  show('no-tank', await page.getByText('Bu bağda yanacaq çəni yoxdur').count());
  const create = page.getByRole('button', { name: '+ Çən yarat' });
  if (await create.count()) show('create', `${await box(create)}|${await style(create, ['backgroundColor', 'fontSize', 'fontWeight', 'borderRadius'])}`);
  for (const name of ['Alış (mədaxil)', 'Verilmə', 'Sayım', 'Çən']) {
    const b = page.getByRole('button', { name, exact: true });
    show(`action ${name}`, (await b.count()) ? `${await box(b)}|${await style(b, ['backgroundColor', 'color', 'borderRadius', 'fontSize'])}` : 'none');
  }
  const cards = page.locator('article');
  show('cards', await cards.count());
  for (let i = 0; i < (await cards.count()); i += 1) {
    const card = cards.nth(i);
    show(`card ${i}`, `${await box(card)}|${await style(card, ['borderRadius', 'paddingTop', 'paddingLeft', 'borderColor'])}`);
    show(`card ${i} text`, (await card.innerText()).replace(/\n/g, ' | '));
    const fill = card.getByTestId('fuel-fill');
    if (await fill.count()) show(`card ${i} fill`, `${await box(fill)}|${await style(fill, ['backgroundColor'])}`);
    show(`card ${i} buttons`, await card.getByRole('button').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label'))));
  }
  const debts = page.getByRole('heading', { name: /litr-borc/ });
  show('debts', (await debts.count()) ? (await debts.locator('xpath=..').innerText()).replace(/\n/g, ' | ') : 'none');
  const rows = page.getByTitle('Detala bax');
  show('rows', await rows.count());
  for (let i = 0; i < Math.min(await rows.count(), 14); i += 1)
    show(`row ${i}`, `${await box(rows.nth(i))}|${(await rows.nth(i).innerText()).replace(/\n/g, ' / ')}`);
  const foot = page.getByText(/^Alışda pul kassadan çıxır/);
  show('footer', (await foot.count()) ? await box(foot) : 'none');
  show('notice', await page.getByText(/Bütün bağlar|bütün bağlar/).count());
});
await step('L2 Tab walk', async () => {
  await page.getByRole('tab', { name: 'Yanacaq' }).focus();
  const walk = [];
  for (let i = 0; i < 11; i += 1) {
    await page.keyboard.press('Tab');
    walk.push(await page.evaluate(() => (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '').trim().slice(0, 24)));
  }
  show('walk', walk);
});
await step('L3 detail', async () => {
  const rows = page.getByTitle('Detala bax');
  const n = await rows.count();
  for (let i = 0; i < n; i += 1) {
    await rows.nth(i).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ timeout: 8000 });
    await page.waitForTimeout(700);
    if (i === 0) {
      show('D frame', `${await box(dialog)}|${await style(dialog, ['borderRadius', 'maxWidth'])}`);
      await page.mouse.click(3, 3);
      show('D after outside', await dialog.count());
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      show('D after Escape', await dialog.count());
      await rows.nth(i).click();
      await dialog.waitFor({ timeout: 8000 });
      await page.waitForTimeout(700);
    }
    show(`D ${i}`, (await dialog.innerText()).replace(/\n/g, ' | '));
    await dialog.getByRole('button', { name: 'Bağla' }).click();
    await page.waitForTimeout(200);
  }
});
show('reads', [...new Set(reads)]);
show('errors', bad);
await browser.close();
