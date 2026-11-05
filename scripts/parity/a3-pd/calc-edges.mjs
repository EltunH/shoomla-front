// A3-PD slice D2 edge set: double click on a mode card, Tab + Space on the cards, hover filter, and NEW after a
// «Bağ» change. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/calc-edges.mjs [proto|app]
import { chromium, drawerOf, openHeaderCreate, openPlantings, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const card = (p, name) => drawerOf(p, side).getByRole('button', { name: new RegExp(`^${name}`) }).first();
const chosen = (p) =>
  drawerOf(p, side).evaluate((root) =>
    [...root.querySelectorAll('button')]
      .filter((b) => /^(Mövcud əkinin qeydi|Yeni əkin)/.test(b.innerText) && getComputedStyle(b).backgroundColor === 'rgb(240, 253, 244)')
      .map((b) => b.innerText.split('\n')[0]),
  );
const statusText = (p) =>
  drawerOf(p, side).evaluate((root) =>
    [...root.querySelectorAll('span')].find((e) => /Anbardan çıxış|kifayət edir|Çatmır/.test(e.innerText) && e.children.length <= 1)?.innerText ?? null,
  );
try {
  const p = await openPlantings(browser, side);
  await openHeaderCreate(p, side);
  await card(p, 'Yeni əkin').dblclick();
  await p.waitForTimeout(500);
  show('double click «Yeni əkin» -> chosen', await chosen(p));
  await card(p, 'Mövcud əkinin qeydi').focus();
  await p.keyboard.press('Tab');
  await p.keyboard.press('Space');
  await p.waitForTimeout(300);
  show('focus Mövcud, Tab, Space -> chosen', await chosen(p));
  await card(p, 'Mövcud əkinin qeydi').focus();
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  show('Enter on Mövcud -> chosen, drawer open', [await chosen(p), await drawerOf(p, side).count()]);
  await card(p, 'Yeni əkin').hover();
  await p.waitForTimeout(200);
  show('hover filter', await card(p, 'Yeni əkin').evaluate((e) => getComputedStyle(e).filter));
  await card(p, 'Yeni əkin').click();
  await drawerOf(p, side).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
  await p.waitForTimeout(900);
  show('NEW then «Bağ» Şamaxı -> chosen, status', [await chosen(p), await statusText(p)]);
} finally {
  await browser.close();
}
