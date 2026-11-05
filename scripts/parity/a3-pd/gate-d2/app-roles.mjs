// A3-PD D2 gate round 1, app only: per demo role, is «Yeni əkmə» there, and does the calc box work in NEW mode
// (the preview is guarded to writers); the empty orchard «Test Bağı» (yeni@) and its list row «+ Əkmə».
// Usage: node scripts/parity/a3-pd/gate-d2/app-roles.mjs
import { chromium, openPlantings, show } from '../h.mjs';
import { calcText, card, typeRange } from './g.mjs';

const browser = await chromium.launch();
try {
  for (const who of ['menecer', 'aqronom', 'operator', 'muhasib', 'baxis', 'yeni']) {
    const p = await openPlantings(browser, 'app', 1280, `${who}@shoomla.az`);
    const header = p.getByRole('button', { name: 'Yeni əkmə' });
    const plus = p.getByRole('button', { name: /^\+?\s*Əkmə$/ });
    show(`${who}: header / row «+ Əkmə» buttons`, [await header.count(), await plus.count()]);
    if (await header.count()) {
      await header.first().click();
      await p.waitForTimeout(900);
      show(`${who}: open`, await calcText(p, 'app'));
      await card(p, 'app', 'Yeni əkin').click();
      await typeRange(p, 'app', '1', '2');
      await p.waitForTimeout(1500);
      show(`${who}: NEW rows 1-2`, await calcText(p, 'app'));
      await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
      await p.waitForTimeout(400);
    }
    if (await plus.count()) {
      await plus.first().click();
      await p.waitForTimeout(900);
      await card(p, 'app', 'Yeni əkin').click();
      await p.waitForTimeout(1200);
      show(`${who}: row «+ Əkmə», NEW`, await calcText(p, 'app'));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
