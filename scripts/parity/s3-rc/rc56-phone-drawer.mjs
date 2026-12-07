// Group RC: how the prototype's phone drawer (aside) closes after a nav click at 390, for rc5 / rc6 phone runs.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc56-phone-drawer.mjs
import { chromium, openAs, show, wait } from './rc56-lib.mjs';
const browser = await chromium.launch();
try {
  const p = await openAs(browser, 390);
  const aside = () => p.locator('aside').first().evaluate((a) => { const r = a.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} vis ${getComputedStyle(a).visibility} tf ${getComputedStyle(a).transform}`; });
  show('aside after nav', await aside());
  show('overlays', await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && d.getClientRects().length).map((d) => `${d.getAttribute('data-dc-tpl')} ${getComputedStyle(d).backgroundColor} z${getComputedStyle(d).zIndex} ${Math.round(d.getBoundingClientRect().width)}`)));
  await p.keyboard.press('Escape'); await wait(p, 400);
  show('aside after Escape', await aside());
  await p.mouse.click(370, 600); await wait(p, 400);
  show('aside after click right', await aside());
} finally { await browser.close(); }
