// Gate S3 B11e2a (round 2), both sides: the Tab order inside the type form from «Ad» (new with a valid name, and edit
// of Plastik yeşik), with the box of each focused control, so the order can be compared with the visual order.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate2-type-taborder.mjs <app|proto> [width]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const CARD = side === 'proto' ? 'div.agri-modal-card' : '[role="dialog"]';
const focus = (p) =>
  p.evaluate((CARD) => {
    const a = document.activeElement;
    if (!a || a === document.body) return 'body';
    const c = [...document.querySelectorAll(CARD)].at(-1);
    const inCard = c && c.contains(a);
    const r = a.getBoundingClientRect();
    const cr = c ? c.getBoundingClientRect() : { x: 0, y: 0 };
    const label = a.placeholder || a.innerText?.trim().split('\n')[0].slice(0, 16) || a.tagName;
    return `${inCard ? '' : 'OUT '}${a.tagName.toLowerCase()} «${label}» @${Math.round(r.x - cr.x)},${Math.round(r.y - cr.y)}`;
  }, CARD);
async function order(p, n) {
  const out = [await focus(p)];
  for (let i = 0; i < n; i++) {
    await p.keyboard.press('Tab');
    out.push(await focus(p));
  }
  return out;
}
const nameBox = (p) => p.locator(CARD).last().locator('input[placeholder="məs. Bim (böyük yeşik)"]');
try {
  const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/materials', width);
  if (side === 'proto') await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 1000);
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await wait(p, 900);
  await nameBox(p).fill('Gate tab');
  await nameBox(p).dispatchEvent('change');
  await wait(p, 900);
  await nameBox(p).focus();
  show('T new, from «Ad»', await order(p, 8));
  await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click();
  await wait(p, 400);
  const pen = side === 'proto'
    ? p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'Plastik yeşik' }).first().locator('button[title="Redaktə"]')
    : p.getByRole('button', { name: 'Redaktə · Plastik yeşik' });
  await pen.click();
  await wait(p, 900);
  await nameBox(p).focus();
  show('T edit, from «Ad»', await order(p, 7));
} finally {
  await browser.close();
}
