// F-B12-3 B-2: app, a detail URL open, then a switch to an orchard without parcels. No login holds a filled and an
// empty orchard, so the run archives every parcel of the other orchard first through the UI (mock state only, gone
// on reload), then opens the detail and switches. Prints the main text and the empty card box; last, B-9: the URL
// of an archived parcel (f2k1, sahib@ defaults).
// Usage: node scripts/parity/s3-b12/detail-switch-empty.mjs [width] [login] [parcel id] [farm] [other farm]
//   defaults: 1280, sahib@shoomla.az, f1k1, «Quba Bağı», «Şamaxı Bağı»
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const parcel = process.argv[4] ?? 'f1k1';
const farm = process.argv[5] ?? 'Quba Bağı';
const other = process.argv[6] ?? 'Şamaxı Bağı';
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1500);
  const pick = async (name) => {
    await p.locator('header button').filter({ hasText: /Bağ|bağlar/ }).first().click();
    await p.waitForTimeout(400);
    await p.getByRole('option', { name }).or(p.getByRole('menuitemradio', { name })).or(p.getByRole('menuitem', { name })).first().click();
    await p.waitForTimeout(1500);
  };
  await pick(other);
  for (;;) {
    const link = p.locator('main a[href^="/orchards/"]:visible').first();
    if (!(await link.count())) break;
    await link.click();
    await p.waitForTimeout(1200);
    await p.getByRole('button', { name: 'Sil' }).click();
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
    await p.waitForTimeout(1500);
  }
  await pick(farm);
  await p.locator(`main a[href="/orchards/${parcel}"]:visible`).first().click();
  await p.waitForTimeout(1500);
  const state = async (step) => {
    const text = (await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 170);
    console.log(`${step}: ${new URL(p.url()).pathname} | ${text}`);
  };
  await state(`open ${parcel} on ${farm}`);
  await pick(other);
  await state(`switch to ${other} (all archived)`);
  const card = p.getByText(/Bu bağda hələ/).first();
  if (await card.count()) {
    const box = await card.evaluate((e) => { const r = e.parentElement.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
    console.log(`empty card x y w h: ${box.join(' ')}`);
  }
  await pick(farm);
  await state(`back to ${farm}`);
  // B-9: an archived parcel URL inside the app session (a reload would reset the mock archive).
  await pick(other);
  await p.evaluate(() => { history.pushState({}, '', '/orchards/f2k1'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(1500);
  await state('archived f2k1 URL');
} finally {
  await browser.close();
}
