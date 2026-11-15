// Gate fieldwork-b19-b20 G-9 re-run (builder): from the Ziyan journal with a search, a category chip and a date range,
// the drawer's query per type. Only «Ziyan jurnalı (filtrə tabe)» follows the screen filters (P:14232); fw, tabel and
// kvartal carry the farm only (P:14249, P:14259, P:14255). Then back to ziyan and «İxrac et»: the file request keeps
// the filters. Also the plain «Sahə işləri» / «Materiallar» / «Bağlar» drawers. MSW memory only, nothing saved.
// Usage: node scripts/parity/s3-b19/ziyan-types-query.mjs [email] [search] [width]
import { chromium } from '@playwright/test';

const [email = 'sahib@shoomla.az', search = 'Golden', width = '1280'] = process.argv.slice(2);
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: Number(width), height: 900 },
  acceptDownloads: true,
});
await context.addInitScript(() => {
  window.__hits = [];
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.includes('/exports')) window.__hits.push(url.replace(/^.*\/v1/, ''));
    return original(input, init);
  };
});
const p = await context.newPage();
await p.goto('http://localhost:5173/finance?tab=write-offs');
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.goto('http://localhost:5173/finance?tab=write-offs');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
await p.getByLabel('axtar: obyekt, səbəb, kim…').fill(search);
await p.getByRole('button', { name: /^Material · / }).click();
await p.locator('main input[type="date"]').nth(0).fill('2026-01-01');
await p.locator('main input[type="date"]').nth(1).fill('2026-12-31');
await p.waitForTimeout(900);
await p.evaluate(() => window.__hits.splice(0));
await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
await p.waitForTimeout(1200);
const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
const sel = drawer.locator('select');
show('ziyan requests', await p.evaluate(() => window.__hits.splice(0)));
for (const type of ['fw', 'tabel', 'kvartal', 'anbar', 'cilame', 'ziyan']) {
  if (!(await sel.locator(`option[value="${type}"]`).count())) {
    show(type, 'not offered');
    continue;
  }
  await sel.selectOption(type);
  await p.waitForTimeout(900);
  show(
    `${type} hint`,
    await drawer
      .locator('p')
      .filter({ hasText: / sətir\. / })
      .first()
      .innerText()
      .catch(() => null),
  );
  show(`${type} requests`, await p.evaluate(() => window.__hits.splice(0)));
}
const download = p.waitForEvent('download');
await drawer.getByRole('button', { name: 'İxrac et' }).click();
show('ziyan file', (await download).suggestedFilename());
show('ziyan file requests', await p.evaluate(() => window.__hits.splice(0)));
for (const [path, button] of [
  ['/field-work', 'İxrac'],
  ['/materials', 'İxrac'],
  ['/orchards', 'İxrac'],
]) {
  await p.goto('http://localhost:5173' + path);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(900);
  await p.evaluate(() => window.__hits.splice(0));
  await p.getByRole('button', { name: button, exact: true }).first().click();
  await p.waitForTimeout(1200);
  show(`${path} first requests`, await p.evaluate(() => window.__hits.splice(0)));
  const s = p.getByRole('dialog', { name: 'Hesabat ixracı' }).locator('select');
  if (await s.locator('option[value="ziyan"]').count()) {
    await s.selectOption('ziyan');
    await p.waitForTimeout(900);
    show(`${path} ziyan requests`, await p.evaluate(() => window.__hits.splice(0)));
  }
}
show(
  'page scroll',
  await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
);
await browser.close();
