// A3-PD D2 gate round 1, app only: after a NEW save of 2 trees, the next header open sampled every 40 ms (does the
// old stock 200 flash from the cache before 198), and NEW 1-84 cancelled then reopened (the first frames).
// Usage: node scripts/parity/a3-pd/gate-d2/app-reopen.mjs
import { chromium, openPlantings, pick, show } from '../h.mjs';
import { card, sample, typeRange } from './g.mjs';

const browser = await chromium.launch();
const header = async (p) => p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
const cancel = async (p) => {
  await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(500);
};
try {
  const p = await openPlantings(browser, 'app');
  await header(p);
  await p.waitForTimeout(600);
  await card(p, 'app', 'Yeni əkin').click();
  await p.waitForTimeout(1200); // NEW with no rows answered and cached: stock 200
  await pick(p, 'app', 'sort axtar…', 'Gala');
  await typeRange(p, 'app', '1', '1', '2');
  await p.waitForTimeout(1000);
  await p.getByRole('dialog').getByRole('button', { name: 'Əkməni yarat' }).click();
  await p.waitForTimeout(1500);
  await header(p);
  show('R1 reopen after NEW save', await sample(p, 'app', 1500));
  await typeRange(p, 'app', '1', '84', '');
  await p.waitForTimeout(1200);
  await cancel(p);
  await header(p);
  show('R2 reopen NEW 1-84 kept draft', await sample(p, 'app', 1500));
} finally {
  await browser.close();
}
