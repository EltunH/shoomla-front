// A3-PD D4 gate round 2: why the prototype shows rangeBad «1–0» before any row is typed on «Test» (nokv-zero.mjs N1):
// print the range fields the header form opens with. Prototype only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/nokv-n1.mjs
import { chromium, openHeaderCreate, openPlantings } from '../h.mjs';
import { banners, d, short, show } from './g.mjs';

const side = 'proto';
const browser = await chromium.launch();
const vals = (p, ph) => d(p, side).getByPlaceholder(ph).evaluateAll((l) => l.map((i) => i.value));
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  show('H0 ranges as opened', [await vals(p, 'başlanğıc'), await vals(p, 'son')]);
  await d(p, side).locator('select').filter({ hasText: 'Quba Bağı' }).first().selectOption({ label: 'Test' });
  await p.waitForTimeout(800);
  show('H1 ranges on Test', [await vals(p, 'başlanğıc'), await vals(p, 'son')]);
  show('H1 banners', short(await banners(p, side)));
} finally {
  await browser.close();
}
