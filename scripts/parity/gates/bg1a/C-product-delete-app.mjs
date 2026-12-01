// Gate BG1a round 1, checker C: delete of the user product «Fındıq» on f1 (RC3 P-24, Q274 b soft delete with the
// impact warning): the detail, the confirm text, the DELETE, the toast, the list after.
// Usage: node scripts/parity/gates/bg1a/C-product-delete-app.mjs [width]
import { chromium, openApp } from '../../proto.mjs';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/products', width);
  const writes = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/products') && r.method() !== 'GET') writes.push(`${r.method()} ${u.pathname}${u.search}`); });
  await page.waitForTimeout(1200);
  await page.locator('table').getByRole('button', { name: 'Fındıq', exact: true }).click(); await page.waitForTimeout(900);
  const d = page.getByRole('dialog').last();
  show('detail', (await d.innerText()).split('\n').filter(Boolean));
  await d.getByRole('button', { name: 'Sil' }).click(); await page.waitForTimeout(900);
  const c = page.getByRole('dialog', { name: 'Silinsin?' });
  show('confirm', (await c.innerText()).split('\n').filter(Boolean));
  await c.getByRole('button', { name: 'Sil' }).dblclick(); await page.waitForTimeout(1300);
  show('writes', writes);
  show('toasts', await page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim())));
  show('rows', await page.locator('table tbody tr td:first-child').allInnerTexts());
} finally { await browser.close(); }
