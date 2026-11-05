// A3-PD D2 gate round 1: NEW mode across the «Bağ» options: the kvartal it lands on and the calc box (stock line with
// no kvartal), both sides; app also: a list row «+ Əkmə» on an orchard that has an empty parcel.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d2/farms.mjs [proto|app]
import { chromium, drawerOf, openHeaderCreate, openPlantings, show } from '../h.mjs';
import { calcText, card } from './g.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side);
  await openHeaderCreate(p, side);
  await card(p, side, 'Yeni əkin').click();
  const farm = drawerOf(p, side).locator('select').first();
  const opts = await farm.evaluate((s) => [...s.options].map((o) => o.text));
  show('farm options', opts);
  for (const o of opts) {
    await farm.selectOption({ label: o });
    await p.waitForTimeout(1200);
    const kv = await drawerOf(p, side).getByPlaceholder('kvartal axtar…').first().inputValue();
    const pr = await drawerOf(p, side).getByPlaceholder('məhsul axtar…').first().inputValue();
    show(`farm ${o}`, { kv, pr, calc: await calcText(p, side) });
  }
} finally {
  await browser.close();
}
