// A3-PD D3 gate round 1 (app): the «Cərgələr» block per role, and with no kvartal (yeni@, empty orchard «Test Bağı»).
// Usage: node scripts/parity/a3-pd/gate-d3/roles.mjs [width]
import { chromium, openHeaderCreate, openPlantings } from '../h.mjs';
import { d, fill, show, state } from './g.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const who of ['menecer', 'muhasib', 'aqronom', 'operator', 'baxis', 'yeni']) {
    const p = await openPlantings(browser, 'app', width, `${who}@shoomla.az`);
    const can = await p.getByRole('button', { name: 'Yeni əkmə' }).count();
    if (!can) {
      show(`${who}`, 'no «Yeni əkmə»');
      await p.context().close();
      continue;
    }
    await openHeaderCreate(p, 'app');
    show(`${who} open`, await state(p, 'app'));
    if (who === 'yeni') {
      await fill(p, 'app', 0, '1', '3', '');
      show(`${who} 1-3 typed`, await state(p, 'app'));
      show(`${who} bar`, await d(p, 'app').evaluate((root) => {
        const bar = root.querySelector('ul[aria-label]');
        const r = bar?.getBoundingClientRect();
        return bar ? `children=${bar.children.length} w=${Math.round(r.width)} h=${Math.round(r.height)} bg=${getComputedStyle(bar).backgroundColor}` : 'no bar';
      }));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
