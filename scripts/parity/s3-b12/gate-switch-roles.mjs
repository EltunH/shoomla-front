// Gate F-B12-3: every login on a detail URL, then each other orchard the picker offers, then back. Read-only.
// Usage: node g-roles.mjs [width]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const cases = [
  ['sahib@shoomla.az', 'f1k1'],
  ['menecer@shoomla.az', 'f1k1'],
  ['muhasib@shoomla.az', 'f1k1'],
  ['baxis@shoomla.az', 'f1k1'],
  ['aqronom@shoomla.az', 'f1k1'],
  ['operator@shoomla.az', 'f1k1'],
  ['yeni@shoomla.az', 'f1k1'],
  ['sezonbaxis@shoomla.az', 'f4k1'],
];
const browser = await chromium.launch();
const flat = (s) => s.replace(/\s+/g, ' ').slice(0, 200);
try {
  for (const [login, parcel] of cases) {
    const p = await openApp(browser, `/orchards/${parcel}`, width, 900, login);
    await p.waitForTimeout(1500);
    const main = async () => flat(await p.locator('main').innerText());
    console.log(`\n### ${login} ${width}`);
    console.log(`open: ${new URL(p.url()).pathname} | ${await main()}`);
    const btn = p.locator('header button').filter({ hasText: /Bağ|bağlar/ }).first();
    if (!(await btn.count())) { console.log('no farm picker'); await p.context().close(); continue; }
    const current = flat(await btn.innerText());
    await btn.click();
    await p.waitForTimeout(400);
    const opts = await p.getByRole('option').or(p.getByRole('menuitemradio')).allInnerTexts();
    console.log(`picker (${current}): ${opts.map(flat).join(' | ')}`);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    for (const o of opts.map((x) => x.trim().split(/\n/)[0].trim())) {
      const name = o.split(' ')[0] === 'Bütün' ? 'Bütün bağlar' : o;
      await btn.click();
      await p.waitForTimeout(400);
      await p.getByRole('option').or(p.getByRole('menuitemradio')).filter({ hasText: name }).first().click();
      await p.waitForTimeout(1500);
      console.log(`-> ${name}: ${new URL(p.url()).pathname} | ${await main()}`);
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
