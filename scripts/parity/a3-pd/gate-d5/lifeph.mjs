// Gate D5 (round 1): the «Məhsuldar ömür» placeholder for every product the drawer's «Məhsul» picker offers (P:16924,
// ekmeLifeDef P:7954), both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/lifeph.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, pickerOpen, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, Number(process.argv[3] ?? 1280));
  await openHeaderCreate(p, side);
  const list = await pickerOpen(p, side, 'məhsul axtar…');
  show('M0 products', list.items);
  await p.keyboard.press('Escape');
  for (const raw of list.items) {
    const o = raw.replace(/^\*/, '');
    await pick(p, side, 'məhsul axtar…', o);
    show(`M1 ${o}`, await drawerOf(p, side).locator('input[placeholder^="boşsa"]').getAttribute('placeholder'));
  }
} finally {
  await browser.close();
}
