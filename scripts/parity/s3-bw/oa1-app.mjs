// Phase OA slice OA1 (owner Q472 b, 2026-11-30): in the kvartal wizard the counterparty field reads «İcarəyə verən» on
// «Subicarə» and «Torpaq sahibi» on «İcarə» / «İcarə (pai)»; the list is the same landowners. Measured on
// http://localhost:5173 (dev server: npx vite) as the Sahib on Quba Bağı: the field label, its options count and box per
// tenure, page overflow and the console errors.
// Usage: node scripts/parity/s3-bw/oa1-app.mjs [width] > scripts/parity/s3-bw/out/oa1-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const page = await openApp(browser, '/orchards', width);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.waitForTimeout(1200);
await page.getByRole('button', { name: /Kvartal/ }).first().click();
const dialog = page.getByRole('dialog');
await dialog.waitFor();
const tenure = dialog.locator('select:has(option[value="SUBLEASE"])');
for (const value of ['OWNED', 'LEASE', 'SHARE_LEASE', 'SUBLEASE']) {
  await tenure.selectOption(value);
  await page.waitForTimeout(300);
  const field = await page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const label = [...d.querySelectorAll('label')].find((l) =>
      /^(Torpaq sahibi|İcarəyə verən)/.test(l.innerText.trim()),
    );
    if (!label) return null;
    const select = label.htmlFor ? document.getElementById(label.htmlFor) : null;
    const r = (select ?? label).getBoundingClientRect();
    return {
      label: label.innerText.trim(),
      options: select ? select.options.length : null,
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    };
  });
  show(`tenure ${value}`, field);
}
show(
  'overflow',
  await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
);
show('console errors', errors);
await browser.close();
