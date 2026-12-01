// Gate BG1a round 2, G-18 reader: the purchase drawer's material picker on «Test Bağı» (yeni@), which reads the
// orchard's material catalogue the fix now seeds with the 7 base materials.
// Usage: node scripts/parity/gates/bg1a/r2/R2-seed-purchase.mjs [width=1280]
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/materials', width, 900, 'yeni@shoomla.az');
  await p.waitForTimeout(1500);
  await p.locator('main').getByRole('button', { name: 'Alış', exact: true }).first().click();
  await p.waitForTimeout(1200);
  const d = p.locator('[role=dialog]').last();
  show('drawer head', await d.evaluate((e) => e.innerText.split('\n').filter(Boolean).slice(0, 6)));
  const combo = d.getByRole('combobox').first();
  show('first combobox', await combo.getAttribute('aria-label').catch(() => null) ?? await combo.getAttribute('placeholder').catch(() => null));
  await combo.click().catch(() => {});
  await p.waitForTimeout(600);
  show('material options', await p.locator('[role=listbox]').first().evaluate((e) => e.innerText.split('\n').filter(Boolean).slice(0, 14)).catch(() => null));
  show('selects', await d.locator('select').evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => o.text).slice(0, 12))));
} finally {
  await browser.close();
}
