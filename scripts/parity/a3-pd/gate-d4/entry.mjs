// A3-PD D4 gate round 1: the range values the header «Yeni əkmə» opens with (both sides), so N1 of nokv-zero.mjs reads right.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/entry.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings } from '../h.mjs';
import { banners, d, short, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  const vals = async () => d(p, side).evaluate((root) => [...root.querySelectorAll('input')].filter((i) => i.offsetParent && /başlanğıc|son/.test(i.placeholder)).map((i) => `${i.placeholder}=${JSON.stringify(i.value)}`));
  show('header create ranges', await vals());
  show('header create banners', short(await banners(p, side)));
} finally {
  await browser.close();
}
