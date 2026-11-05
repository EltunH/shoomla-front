// A3-PD D3 gate round 1: what the trees-per-row placeholders and the strip show in the first moments after a remove
// or an edit (the preview answer belongs to the old ranges), both sides. f1k1, base Golden: 9-12 needs a count
// (Rozblov on 10), 41-44 is the same sort.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/stale.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { clickBtn, d, fill, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const snap = (p) =>
  d(p, side).evaluate((root) => {
    const vis = (e) => e && e.offsetParent !== null;
    const tprs = [...root.querySelectorAll('input')].filter((i) => vis(i) && i.title?.startsWith('Hər cərgədə ağac sayı'));
    const froms = [...root.querySelectorAll('input')].filter((i) => vis(i) && i.placeholder === 'başlanğıc');
    const axis = [...root.querySelectorAll('div, p')].findLast((x) => vis(x) && /^cərgə 1\s*cərgə \d+$/.test(x.innerText.trim()));
    const segs = axis?.previousElementSibling ? [...axis.previousElementSibling.children].slice(0, 6).map((s) => s.title) : [];
    return `${froms.map((f, i) => `${f.value}:${tprs[i]?.placeholder}`).join(' ; ')} | ${segs.join(',')}`;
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
  await clickBtn(p, side, /İnterval əlavə et/);
  await fill(p, side, 1, '41', '44');
  await p.waitForTimeout(800);
  show('before', await snap(p));
  await d(p, side).locator('button').filter({ has: p.locator('svg.lucide-trash-2, svg.lucide-trash2, i[data-lucide="trash-2"], svg[data-lucide="trash-2"]') }).first().click();
  show('after removing 9-12', await sample(p));
  await d(p, side).getByPlaceholder('başlanğıc').first().fill('9');
  show('after typing 9 into 41', await sample(p));
} finally {
  await browser.close();
}
