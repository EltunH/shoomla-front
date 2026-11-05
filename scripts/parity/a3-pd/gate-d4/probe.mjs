// A3-PD D4 gate round 1: the drawer fields and the kvartal / orchard pickers, to find the section and no-kvartal states.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/probe.mjs [proto|app]
import { chromium, drawerState, openHeaderCreate, openPlantings, pickerOpen, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  show('state', await drawerState(p, side));
  show('kvartals', await pickerOpen(p, side, 'kvartal axtar…'));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  const farm = await p.evaluate(() => [...document.querySelectorAll('input')].filter((i) => i.offsetParent).map((i) => i.placeholder));
  show('placeholders', farm);
} finally {
  await browser.close();
}
