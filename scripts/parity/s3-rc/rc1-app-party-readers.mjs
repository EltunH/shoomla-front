// Group RC slice RC1: the party tabs read the pieces RC1 changed (SearchInput «Təmizlə» rule and colour, the Registry
// sub-nav heads / items, the phone «Bölmə» select). Read only, Sahib on Quba Bağı, the customers tab.
// Usage: node scripts/parity/s3-rc/rc1-app-party-readers.mjs [width=1280]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/registry/customers', width, 900);
  await p.waitForTimeout(800);
  const q = p.locator('main input[type="search"]');
  const clear = () => p.locator('main').getByRole('button', { name: 'Təmizlə' });
  await q.fill('   '); await p.waitForTimeout(500);
  show('P spaces: Təmizlə shown', await clear().count());
  show('P spaces: rows', await p.locator(width < 768 ? 'main ul li' : 'main table tbody tr').count());
  await q.fill('Bakı'); await p.waitForTimeout(700);
  show('P «Bakı»: Təmizlə', await clear().evaluate((b) => { const c = getComputedStyle(b); return [c.color, c.fontSize, c.fontWeight, b.offsetWidth, b.offsetHeight]; }));
  await clear().click(); await p.waitForTimeout(700);
  show('P after Təmizlə', { value: await q.inputValue(), rows: await p.locator(width < 768 ? 'main ul li' : 'main table tbody tr').count() });
  if (width < 768) {
    show('P select', await p.locator('#registry-section').evaluate((s) => [s.value, [...s.options].map((o) => o.value)]));
  } else {
    show('P sub-nav', await p.locator('nav a[href^="/registry/"], nav p').evaluateAll((a) => a.filter((e) => e.getClientRects().length).map((e) => `${e.innerText.trim()}|${getComputedStyle(e).fontWeight}|${getComputedStyle(e).color}`)));
  }
} finally {
  await browser.close();
}
