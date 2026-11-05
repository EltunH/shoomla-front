// A3-PD D3 gate round 2: what a range placeholder and the strip show in the first moments after a change that is not
// in the range itself (section, kvartal). The G-6 fix keeps an answer for a range while that range's own request entry
// is unchanged. f1k1, base Golden, range 9-12 (needs a count: Rozblov on 10). Both sides, 30 ms sampling.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/r2-stale-base.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { d, fill, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const snap = (p) =>
  d(p, side).evaluate((root) => {
    const vis = (e) => e && e.offsetParent !== null;
    const tprs = [...root.querySelectorAll('input')].filter((i) => vis(i) && i.title?.startsWith('Hər cərgədə ağac sayı'));
    const froms = [...root.querySelectorAll('input')].filter((i) => vis(i) && i.placeholder === 'başlanğıc');
    const axis = [...root.querySelectorAll('div, p')].findLast((x) => vis(x) && /^cərgə 1\s*cərgə \d+$/.test(x.innerText.trim()));
    const segs = axis?.previousElementSibling ? [...axis.previousElementSibling.children].map((s) => s.title.replace('cərgə ', '')) : [];
    const amber = (i) => (getComputedStyle(i).borderTopColor === 'rgb(245, 158, 11)' ? ' amber' : '');
    return `${froms.map((f, i) => `${f.value}-${tprs[i] && f.parentElement.querySelectorAll('input')[1].value}:${tprs[i]?.placeholder}${amber(tprs[i])}`).join(' ; ')} | ${axis?.innerText.replace(/\s+/g, ' ')} | ${segs.slice(0, 5).join(',')}${segs.length > 5 ? ',…(' + segs.length + ')' : ''}`;
  });
async function sample(p, ms = 1500, step = 30) {
  const seen = [];
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await snap(p);
    if (seen.at(-1)?.s !== s) seen.push({ t: Date.now() - t0, s });
    await p.waitForTimeout(step);
  }
  return seen;
}
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, side, 0, '9', '12', '');
  await p.waitForTimeout(800);
  show('before', await snap(p));
  const sel = d(p, side).locator('select').filter({ has: p.locator('option', { hasText: 'Bütün cərgə boyu' }) }).first();
  await sel.selectOption({ index: 1 });
  show('after section 1', await sample(p));
  await sel.selectOption({ index: 0 });
  await p.waitForTimeout(1000);
  show('back to whole row', await snap(p));
  // Pick without the helper's 300 ms wait, so the first moments are sampled.
  await d(p, side).getByPlaceholder('kvartal axtar…').first().click();
  await p.waitForTimeout(300);
  const opt =
    side === 'app'
      ? p.getByRole('option', { name: 'Alma bağı · 2-ci kvartal', exact: true })
      : p.locator('[data-selbox] > div > div').filter({ hasText: /^Alma bağı · 2-ci kvartal$/ });
  await opt.first().click();
  show('after kvartal Alma 2', await sample(p));
} finally {
  await browser.close();
}
