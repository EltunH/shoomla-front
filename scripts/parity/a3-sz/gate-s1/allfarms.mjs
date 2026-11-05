// Gate A3-SZ S1: «Sezonu bağla» in the «Bütün bağlar» scope (owner OQ-2 c: view only in the app).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/allfarms.mjs [proto|app]
import { protoFarm } from '../../a3-pl/gate/h.mjs';
import { chromium, open, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await open(browser, side, 1280);
  if (side === 'app') {
    await p.evaluate(() => localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 })));
    await p.reload();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(800);
  } else await protoFarm(p, 'Bütün bağlar');
  const manage = p.getByRole('button', { name: /İdarə et/ });
  const m = await manage.count();
  if (m) {
    await manage.first().click();
    await p.waitForTimeout(600);
  }
  show('all farms', { manage: m, closeButtons: await p.getByRole('button', { name: /^Sezonu bağla$/ }).count() });
} finally {
  await browser.close();
}
