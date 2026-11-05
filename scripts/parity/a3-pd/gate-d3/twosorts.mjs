// A3-PD D3 gate round 1 (app): the owner data has a second whole-row planting on f1k1 (Golden 60-63, 70 a row, on the
// Fuji rows). Create it in the mock, then type 60-62 with base Golden: the prototype shows «avto 70» and red (same).
// Usage: node scripts/parity/a3-pd/gate-d3/twosorts.mjs
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { fill, show, state } from './g.mjs';

const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, 'app', 1280);
  await openHeaderCreate(p, 'app');
  await pick(p, 'app', 'sort axtar…', 'Golden');
  await fill(p, 'app', 0, '60', '63', '70');
  await p.locator('input[type=date]').last().fill('2026-03-15');
  await p.getByRole('button', { name: /^Əkməni yarat$/ }).click();
  await p.waitForTimeout(1500);
  await openHeaderCreate(p, 'app');
  await pick(p, 'app', 'sort axtar…', 'Golden');
  await fill(p, 'app', 0, '60', '62', '');
  show('60-62 Golden after a Golden 60-63 add', await state(p, 'app'));
} finally {
  await browser.close();
}
