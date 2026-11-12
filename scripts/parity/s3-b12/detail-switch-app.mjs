// F-B12-3: app, parcel detail URL open, then an orchard switch: another orchard, back, «Bütün bağlar». After each
// step: url path and the first text of main. Read-only.
// Usage: node scripts/parity/s3-b12/detail-switch-app.mjs [width] [login] [parcel id] [farm] [other farm]
//   defaults: 1280, sezon@shoomla.az, f4k1, «Sezon Bağı», «Böyük Bağ»
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sezon@shoomla.az';
const parcel = process.argv[4] ?? 'f4k1';
const farm = process.argv[5] ?? 'Sezon Bağı';
const other = process.argv[6] ?? 'Böyük Bağ';
const browser = await chromium.launch();
try {
  const p = await openApp(browser, `/orchards/${parcel}`, width, 900, login);
  await p.waitForTimeout(1500);
  const pick = async (name) => {
    await p.locator('header button').filter({ hasText: /Bağ|bağlar/ }).first().click();
    await p.waitForTimeout(400);
    await p.getByRole('option', { name }).or(p.getByRole('menuitemradio', { name })).or(p.getByRole('menuitem', { name })).first().click();
    await p.waitForTimeout(1500);
  };
  const state = async (step) => {
    const text = (await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 170);
    console.log(`${step}: ${new URL(p.url()).pathname} | ${text}`);
  };
  await state(`open ${parcel} on ${farm}`);
  await pick(other);
  await state(`switch to ${other}`);
  await pick(farm);
  await state(`back to ${farm}`);
  try {
    await pick('Bütün bağlar');
    await state('Bütün bağlar');
  } catch {
    console.log('Bütün bağlar: not offered to this login');
  }
} finally {
  await browser.close();
}
