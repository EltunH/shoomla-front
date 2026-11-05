// A3-PD D3 gate round 2: a range sort override (Gala) when the kvartal changes to another kvartal of the SAME product
// (Alma 1-ci -> Alma 2-ci): does the override stay (prototype P:13451 keeps it, the sort is still valid)? Both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/r2-switch-same.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { fill, clickBtn, pickRange, show, state } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, side, 0, '1', '3', '5');
  await clickBtn(p, side, /sort\/tarix fərqləndir/);
  await pickRange(p, side, 0, 'Gala');
  show('S1 Gala on Alma 1', await state(p, side));
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 2-ci kvartal');
  await p.waitForTimeout(1200);
  show('S2 after Alma bağı · 2-ci kvartal', await state(p, side));
} finally {
  await browser.close();
}
