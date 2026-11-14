// Gate land-b16-b17: the prototype kvartal detail grid at 1280 without a picked row (rows card vs attribute card).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/land-b16-b17-gate/proto-grid.mjs
// Round 2: a fresh prototype page per kvartal (the nav click does not leave a kvartal detail), plain text locator.
import { chromium, openProto } from '../proto.mjs';
const browser = await chromium.launch();
for (const label of ['1-ci kvartal', '2-ci kvartal', '4-cü kvartal']) {
  const p = await openProto(browser, 1280);
  await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
  await p.waitForTimeout(900);
  await p.locator('main').getByText(label, { exact: true }).first().click();
  await p.waitForTimeout(900);
  console.log(label, await p.evaluate(() => {
    const g = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).display === 'grid' && /Cərgələr → sort/.test(d.innerText) && [...d.children].some((c) => /^Cərgələr → sort/.test(c.innerText.trim())));
    const c = getComputedStyle(g);
    return `rows ${c.gridTemplateRows} | ${[...g.children].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.y)}..${Math.round(r.bottom)} (${Math.round(r.height)})`; }).join(' ; ')}`;
  }));
  await p.context().close();
}
await browser.close();
