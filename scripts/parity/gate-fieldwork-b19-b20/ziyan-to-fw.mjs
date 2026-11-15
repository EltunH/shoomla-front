// Group gate B19 + B20: the Ziyan journal drawer («Ziyan jurnalı (filtrə tabe)») with a search typed, then another
// type picked (fw, tabel, kvartal): which query each preview / file request carries. MSW memory only.
// Usage: node scripts/parity/gate-fieldwork-b19-b20/ziyan-to-fw.mjs <email> <search>
import { chromium } from '@playwright/test';

const [email = 'sahib@shoomla.az', search = 'Golden'] = process.argv.slice(2);
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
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
const box = p.locator('main input[type="search"], main input[placeholder]').first();
await box.fill(search);
await p.waitForTimeout(900);
await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
await p.waitForTimeout(1200);
const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
show('ziyan requests', await p.evaluate(() => window.__hits.splice(0)));
for (const type of ['fw', 'tabel', 'kvartal']) {
  const sel = drawer.locator('select');
  if (!(await sel.locator(`option[value="${type}"]`).count())) { show(type, 'not offered'); continue; }
  await sel.selectOption(type);
  await p.waitForTimeout(900);
  show(`${type} hint`, await drawer.locator('p').filter({ hasText: / sətir\. / }).first().innerText().catch(() => null));
  show(`${type} requests`, await p.evaluate(() => window.__hits.splice(0)));
}
await browser.close();
