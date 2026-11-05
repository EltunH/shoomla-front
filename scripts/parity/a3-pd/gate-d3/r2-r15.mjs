// A3-PD D3 gate round 2 (G-8 reach): the R-15 same / needCount save answers write their rows as the prototype's
// rangeStr («1–3, 6–7»). App only (the prototype shows the same rows in its D4 banners, P:13335-13364).
// Usage: node scripts/parity/a3-pd/gate-d3/r2-r15.mjs [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { clickBtn, d, fill, show } from './g.mjs';

const W = Number(process.argv[2] || 1280);
const browser = await chromium.launch();
const alerts = (p) =>
  d(p, 'app').evaluate((el) => [...el.querySelectorAll('[role=alert]')].filter((x) => x.offsetParent).map((x) => x.innerText.trim().slice(0, 160)));
try {
  for (const [name, sort, ranges] of [
    ['same', 'Golden', [['1', '3'], ['6', '7']]],
    ['needCount', 'Fuji', [['1', '3'], ['5', '5'], ['10', '10']]],
  ]) {
    const p = await openPlantings(browser, 'app', W);
    await openHeaderCreate(p, 'app');
    await pick(p, 'app', 'sort axtar…', sort);
    for (let i = 0; i < ranges.length; i += 1) {
      if (i > 0) await clickBtn(p, 'app', /İnterval əlavə et/);
      await fill(p, 'app', i, ranges[i][0], ranges[i][1]);
    }
    await p.getByRole('button', { name: /^Əkməni yarat$/ }).click();
    await p.waitForTimeout(1500);
    show(`${name} ${sort} ${JSON.stringify(ranges)}`, await alerts(p));
    await p.context().close();
  }
} finally {
  await browser.close();
}
