// Gate S3 B11e2a (round 1), both sides: the type form's overlay colour and z-index and the card's enter animation.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-type-overlay.mjs <proto|app>
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
try {
  const p = side === 'proto' ? await openProto(browser, 1280) : await openApp(browser, '/materials', 1280);
  if (side === 'proto') await protoNav(p, 1280, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await p.waitForTimeout(900);
  console.log(JSON.stringify(await p.evaluate((side) => {
    const card = side === 'proto' ? [...document.querySelectorAll('div.agri-modal-card')].at(-1) : [...document.querySelectorAll('[role="dialog"]')].at(-1);
    const els = [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); return s.position === 'fixed' && s.backgroundColor !== 'rgba(0, 0, 0, 0)' && e.getBoundingClientRect().width >= innerWidth - 1 && e.getBoundingClientRect().height >= innerHeight - 1; });
    const cs = getComputedStyle(card);
    return { overlays: els.map((e) => `${e.tagName} bg ${getComputedStyle(e).backgroundColor} z ${getComputedStyle(e).zIndex}`), anim: `${cs.animationName} ${cs.animationDuration}`, shadow: cs.boxShadow };
  }, side)));
} finally {
  await browser.close();
}
