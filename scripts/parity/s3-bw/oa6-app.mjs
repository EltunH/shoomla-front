// Phase OA slice OA6 (owner Q585 b, 2026-11-30): the stock line carries the material's own store category (BR-56), so
// the «İnventar · Gübrə-dərman · Ting» cards in Materiallar › Anbar filter for every reader, the Operator too (its
// catalogue read is 403). Measured on http://localhost:5173 (dev server: npx vite) on Quba Bağı (f1) as the Operator,
// the Sahib and the Viewer: the stock answer's category keys, the «Anbarda» rows per card, /v1 answers >= 400 (the
// Operator's catalogue 403 is the known refusal), console errors and page overflow.
// Usage: node scripts/parity/s3-bw/oa6-app.mjs [width] > scripts/parity/s3-bw/out/oa6-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const CARDS = ['İnventar', 'Gübrə-dərman', 'Ting'];

for (const email of ['operator@shoomla.az', 'sahib@shoomla.az', 'baxis@shoomla.az']) {
  const page = await openApp(browser, '/materials', width, 900, email);
  const errors = [];
  const bad = [];
  const stockCategories = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', async (r) => {
    if (!r.url().includes('/v1/')) return;
    if (r.status() >= 400) bad.push(`${r.status()} ${new URL(r.url()).pathname}`);
    if (/\/v1\/materials\/stock\?/.test(r.url()) && r.ok()) {
      const json = await r.json().catch(() => null);
      for (const row of json?.data ?? []) stockCategories.push(`${row.name}=${row.category}`);
    }
  });
  await page.evaluate(() => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'f1' }, version: 1 }));
  });
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.getByRole('heading', { name: 'Anbarda' }).first().waitFor();
  const inStockRows = () =>
    page.evaluate(() => {
      const heading = [...document.querySelectorAll('h2, h3, h4')].find(
        (h) => h.innerText.trim() === 'Anbarda',
      );
      const section = heading?.closest('section');
      return section
        ? [...section.querySelectorAll('[aria-expanded]')]
            .filter((b) => b.offsetParent !== null)
            // The row button is empty and named by its labelled spans (StockGroup.tsx MaterialRow).
            .map((b) => document.getElementById(b.getAttribute('aria-labelledby').split(' ')[0])?.textContent.trim())
        : null;
    });
  console.log(`== ${email} @${width}`);
  show('Hamısı rows', await inStockRows());
  for (const name of CARDS) {
    const card = page
      .locator('button[aria-pressed]', { hasText: name })
      .locator('visible=true')
      .first();
    await card.click();
    await page.waitForTimeout(300);
    show(`card ${name} pressed`, await card.getAttribute('aria-pressed'));
    show(`card ${name} rows`, await inStockRows());
  }
  show('stock categories', [...new Set(stockCategories)]);
  show(
    'overflow',
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  );
  show('/v1 >= 400', [...new Set(bad)]);
  show('console errors', errors);
  await page.context().close();
}
await browser.close();
