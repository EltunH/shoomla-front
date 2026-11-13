// S3 B14a: a long hit line in the prototype («Golden» on Quba Bağı: six row runs), its box and the box of its two
// texts, one width. Read-only. Usage: SHOOMLA_OWNER_DATA=<file> node finder-proto-wrap.mjs [width]
import { chromium, openProto, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 390);
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText('Quba Bağı', { exact: true }).first().click();
  await p.waitForTimeout(900);
  await p.locator('main button').filter({ hasText: /^Filtr/ }).first().click();
  await p.waitForTimeout(400);
  await p.locator('main button').filter({ hasText: /^Golden$/ }).first().click();
  await p.waitForTimeout(500);
  const out = await p.evaluate(() => {
    const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
    const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
    const hitsBox = t.parentElement.nextElementSibling.nextElementSibling;
    return [...hitsBox.children].map((h) => `«${h.innerText.trim().replace(/\n/g, ' | ')}» ${box(h)} :: ${[...h.children].map(box).join(' ;; ')}`);
  });
  out.forEach((line) => console.log(line));
} finally {
  await browser.close();
}
