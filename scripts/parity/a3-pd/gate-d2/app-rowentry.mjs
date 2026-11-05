// A3-PD D2 gate round 1, app only: the list row «+ Əkmə» on each orchard after «Yeni əkin» was chosen in the header:
// which mode it starts with. Usage: node scripts/parity/a3-pd/gate-d2/app-rowentry.mjs
import { chromium, openHeaderCreate, openPlantings, show } from '../h.mjs';
import { calcText, card } from './g.mjs';

const browser = await chromium.launch();
const chosen = (p) =>
  p.getByRole('dialog').evaluate((root) =>
    [...root.querySelectorAll('button[aria-pressed]')].map((b) => (b.getAttribute('aria-pressed') === 'true' ? '*' : '') + b.innerText.split('\n')[0]),
  );
try {
  const p = await openPlantings(browser, 'app');
  for (const farm of ['Quba Bağı', 'Şamaxı Bağı']) {
    if (farm !== 'Quba Bağı') {
      await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
      await p.getByText(farm, { exact: true }).last().click();
      await p.waitForTimeout(1000);
    }
    await openHeaderCreate(p, 'app');
    await card(p, 'app', 'Yeni əkin').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
    await p.waitForTimeout(400);
    const plus = p.getByRole('button', { name: '+ Əkmə', exact: true });
    show(`${farm}: row «+ Əkmə» count`, await plus.count());
    if (await plus.count()) {
      await plus.first().click();
      await p.waitForTimeout(1000);
      show(`${farm}: row entry chosen, calc`, [await chosen(p), await calcText(p, 'app')]);
      await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
      await p.waitForTimeout(400);
    }
  }
} finally {
  await browser.close();
}
