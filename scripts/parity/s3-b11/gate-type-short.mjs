// Gate S3 B11e2a (round 1), both sides: a short phone viewport (390 x 560) with the similar box open, so the card
// scrolls: the card box, whether the title row and the buttons stay in view at the top and after scrolling the card.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-type-short.mjs <proto|app>
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
try {
  const p = side === 'proto' ? await openProto(browser, 390, 560) : await openApp(browser, '/materials', 390, 560);
  if (side === 'proto') await protoNav(p, 390, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await p.waitForTimeout(900);
  const sel = side === 'proto' ? 'div.agri-modal-card' : '[role="dialog"]';
  const nameEl = p.locator(sel).last().locator('input[placeholder="məs. Bim (böyük yeşik)"]');
  await nameEl.fill('Anker qutusu');
  await nameEl.dispatchEvent('change');
  await p.waitForTimeout(900);
  const probe = () => p.evaluate((sel) => {
    const c = [...document.querySelectorAll(sel)].at(-1);
    const r = c.getBoundingClientRect();
    const scroller = [c, ...c.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY));
    const title = [...c.querySelectorAll('*')].find((e) => e.children.length === 0 && /^Yeni tara növü/.test(e.textContent.trim()));
    const save = [...c.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Yadda saxla');
    const tr = title.getBoundingClientRect(), sr = save.getBoundingClientRect();
    return { card: [Math.round(r.y), Math.round(r.height)], scroller: scroller ? `${scroller.tagName} ${scroller.scrollHeight}/${scroller.clientHeight} top ${scroller.scrollTop}` : null, title: [Math.round(tr.y), Math.round(tr.bottom)], save: [Math.round(sr.y), Math.round(sr.bottom)], vh: innerHeight };
  }, sel);
  show('S0 top', await probe());
  await p.evaluate((sel) => { const c = [...document.querySelectorAll(sel)].at(-1); const s = [c, ...c.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (s) s.scrollTop = 100; }, sel);
  await p.waitForTimeout(300);
  show('S1 scrolled 100', await probe());
} finally {
  await browser.close();
}
