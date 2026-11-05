// A3-PD D3 gate round 2 (G-10): «avto min–max» over rows of two lengths and a section a short row does not reach
// («avto 0», strip of those rows). Proto: owner «Şaftalı bağı · 2-ci kvartal» (row groups of different length) and
// «Alma bağı · 1-ci kvartal» (90 rows, 180 / 144 m, per the round-1 note); app: mock f2k4 (rows 1-10 100 m, 11-20 60 m,
// sections 60 / 40 m). Prints the kvartal geometry the prototype holds, then the placeholders per range and section.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/r2-g10.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { d, fill, clickBtn, show, state } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  let kv;
  let ranges;
  if (side === 'app') {
    await d(p, side).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
    await p.waitForTimeout(900);
    kv = 'Alma bağı · 2-ci parsel';
    ranges = [['9', '12'], ['1', '10'], ['11', '20'], ['12', '12'], ['1', '20']];
  } else {
    kv = process.argv[3] ?? 'Şaftalı bağı · 2-ci kvartal';
    const geo = await p.evaluate((name) => {
      const ud = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
      return Object.keys(ud).filter((k) => /kvartal/i.test(k)).map((k) => [k, JSON.stringify(ud[k]).slice(0, 1500)]);
    }, kv);
    show('kvartal keys', geo.map((g) => g[0]));
    ranges = (process.argv[4] ?? '1-65,52-65,1-10,60-65').split(',').map((r) => r.split('-'));
  }
  await pick(p, side, 'kvartal axtar…', kv);
  await p.waitForTimeout(800);
  for (let i = 0; i < ranges.length; i += 1) {
    if (i > 0) await clickBtn(p, side, /İnterval əlavə et/);
    await fill(p, side, i, ranges[i][0], ranges[i][1]);
  }
  const sel = d(p, side).locator('select').filter({ has: p.locator('option', { hasText: 'Bütün cərgə boyu' }) }).first();
  const opts = await sel.locator('option').allInnerTexts();
  show('section options', opts);
  for (let k = 0; k < opts.length; k += 1) {
    await sel.selectOption({ index: k });
    await p.waitForTimeout(1200);
    const s = await state(p, side);
    show(`${opts[k]}`, { lines: s.lines.map((l) => l.replace(/ trash=\d.*$/, '')), segs: s.segs });
  }
} finally {
  await browser.close();
}
