// A3-PD D2 gate round 1: what the calc box shows right after a change (mode, product, rows, kvartal), sampled every
// 40 ms, both sides. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d2/stale.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick, pickerOpen, show } from '../h.mjs';
import { card, sample, typeRange } from './g.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side);
  await openHeaderCreate(p, side);
  await typeRange(p, side, '1', '84');
  await p.waitForTimeout(1500);
  show('S0 retro 1-84 settled', await sample(p, side, 200));
  await card(p, side, 'Yeni əkin').click();
  show('S1 click «Yeni əkin» (short)', await sample(p, side));
  await typeRange(p, side, '1', '2');
  show('S2 rows 1-2 under NEW', await sample(p, side));
  await pick(p, side, 'məhsul axtar…', 'Şaftalı');
  show('S3 product -> Şaftalı under NEW', await sample(p, side, 2000));
  await pick(p, side, 'məhsul axtar…', 'Alma');
  show('S4 product -> Alma under NEW', await sample(p, side, 2000));
  show('S5 kvartal options', (await pickerOpen(p, side, 'kvartal axtar…')).items.slice(0, 8));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
} finally {
  await browser.close();
}
