// F-B12-3: the list an orchard switch shows on a detail URL against the same orchard's list opened at /orchards,
// element by element (every visible element in main: tag, text start, x y w h). Prints the differences only.
// Usage: node scripts/parity/s3-b12/detail-switch-geo.mjs [width] [login] [parcel id] [farm] [other farm]
//   defaults: 1280, sezon@shoomla.az, f4k1, «Sezon Bağı», «Böyük Bağ»
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sezon@shoomla.az';
const parcel = process.argv[4] ?? 'f4k1';
const farm = process.argv[5] ?? 'Sezon Bağı';
const other = process.argv[6] ?? 'Böyük Bağ';
const browser = await chromium.launch();
const pick = async (p, name) => {
  await p.locator('header button').filter({ hasText: /Bağ|bağlar/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByRole('option', { name }).or(p.getByRole('menuitemradio', { name })).or(p.getByRole('menuitem', { name })).first().click();
  await p.waitForTimeout(1500);
};
const boxes = (p) =>
  p.locator('main').evaluate((main) =>
    [...main.querySelectorAll('*')]
      .filter((e) => e.getClientRects().length)
      .map((e) => {
        const r = e.getBoundingClientRect();
        const text = (e.innerText ?? '').replace(/\s+/g, ' ').slice(0, 24);
        return `${e.tagName.toLowerCase()} «${text}» ${Math.round(r.x)} ${Math.round(r.y)} ${Math.round(r.width)} ${Math.round(r.height)}`;
      }),
  );
try {
  const direct = await openApp(browser, '/orchards', width, 900, login);
  await direct.waitForTimeout(1500);
  await pick(direct, farm);
  await pick(direct, other);
  const a = await boxes(direct);
  const viaDetail = await openApp(browser, `/orchards/${parcel}`, width, 900, login);
  await viaDetail.waitForTimeout(1500);
  await pick(viaDetail, other);
  const b = await boxes(viaDetail);
  console.log(`width ${width}: /orchards ${a.length} elements, via ${parcel} ${b.length} elements`);
  let diff = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (a[i] === b[i]) continue;
    diff += 1;
    if (diff <= 15) console.log(`  #${i}\n    list:   ${a[i]}\n    detail: ${b[i]}`);
  }
  console.log(`differences: ${diff}`);
} finally {
  await browser.close();
}
