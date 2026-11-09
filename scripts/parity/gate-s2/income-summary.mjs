// Gate S2 round 1, Q54 a: the income-summary answer and the «Satış xülasəsi» card, for the Sahib's own orchard and for
// «Bütün bağlar»; plus the sales per product the page lists, to see which sold fruits have no clause / no cost.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/income-summary.mjs
//   [width] [email]
import { open, signIn, withDb, hScroll, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const { browser, page, errors } = await open(width, '/finance?tab=income');
let summary = null;
page.on('response', async (r) => {
  if (r.url().includes('/finance/income-summary')) {
    try {
      summary = { url: r.url().replace(/^.*\/v1/, ''), body: (await r.json()).data };
    } catch {
      summary = 'unreadable';
    }
  }
});
const card = async () => {
  const section = page.locator('section', { hasText: 'Satış xülasəsi' }).first();
  await section.waitFor();
  await page.waitForTimeout(1200);
  return (await section.innerText()).replace(/\n+/g, ' | ');
};
try {
  await page.getByLabel('E-poçt').waitFor();
  show(
    'seed sales (farm, product, kg)',
    await withDb(
      page,
      `return m.db.financeEvents.filter((e) => e.kind === 'SALE' || /^GS-/.test(e.docNo ?? '')).map((e) => [e.farmId, e.docNo, e.product, (e.quantityGram ?? 0) / 1000, e.state ?? '']);`,
    ),
  );
  await signIn(page, email);
  show('card (own farm)', await card());
  show('summary (own farm)', summary);
  // «Bütün bağlar» from the header switcher.
  const switcher = page.getByRole('button', { name: /Bağ seçimi/ }).or(page.getByLabel('Bağ seçimi')).first();
  await switcher.click();
  await page.getByRole('option', { name: /Bütün bağlar/ }).or(page.getByRole('menuitemradio', { name: /Bütün bağlar/ })).or(page.getByRole('button', { name: /Bütün bağlar/ })).first().click();
  summary = null;
  await page.waitForTimeout(1500);
  show('card (Bütün bağlar)', await card());
  show('summary (Bütün bağlar)', summary);
  show('h-scroll', await hScroll(page));
  show('console errors', errors);
} finally {
  await browser.close();
}
