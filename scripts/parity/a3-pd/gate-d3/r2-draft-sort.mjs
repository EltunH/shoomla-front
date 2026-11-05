// A3-PD D3 gate round 2: the kept draft (OQ-30 a) with a range SORT override (the G-5 fix clears range sorts on a
// kvartal / product / orchard pick): cancel, open «Yeni əkmə» again, is Gala still there? Both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/r2-draft-sort.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { clickBtn, fill, pickRange, show, state } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, side, 0, '1', '3', '5');
  await clickBtn(p, side, /sort\/tarix fərqləndir/);
  await pickRange(p, side, 0, 'Gala');
  show('S1 before cancel', (await state(p, side)).lines);
  await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
  await p.waitForTimeout(800);
  await openHeaderCreate(p, side);
  await p.waitForTimeout(800);
  const s = await state(p, side);
  show('S2 header again', { lines: s.lines, segs: s.segs?.slice(0, 40) });
} finally {
  await browser.close();
}
