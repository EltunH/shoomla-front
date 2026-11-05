// A3-PD D3 gate round 1: placeholders and strip with a section chosen on «Alma bağı · 1-ci kvartal» (two sections of
// 105 m in the owner data and in the mock f1k1), both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/sections.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { clickBtn, d, fill, show, state } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  const root = d(p, side);
  const scope = root.locator('select').filter({ hasText: 'Bütün cərgə boyu' });
  show('options', await scope.locator('option').allInnerTexts());
  await fill(p, side, 0, '1', '5', '');
  await clickBtn(p, side, /İnterval əlavə et/);
  await fill(p, side, 1, '9', '12');
  await clickBtn(p, side, /İnterval əlavə et/);
  await fill(p, side, 2, '80', '99');
  for (const idx of [1, 2, 0]) {
    await scope.selectOption({ index: idx });
    await p.waitForTimeout(1000);
    show(`section option ${idx}`, await state(p, side));
  }
} finally {
  await browser.close();
}
