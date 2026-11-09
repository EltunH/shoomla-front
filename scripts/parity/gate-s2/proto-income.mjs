// Gate S2 round 1, Q54 a prototype side: Maliyyə › Gəlir «Satış xülasəsi» (figures and the «Canlı maya» note,
// P:12700-12705) with the owner's data, for the default farm and «Bütün bağlar» if offered.
// Usage (SHOOMLA_OWNER_DATA set): node scripts/parity/gate-s2/proto-income.mjs [width]
import { chromium, openProto } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const page = await openProto(browser, width);
  await page.getByText('Maliyyə', { exact: true }).first().click();
  await page.waitForTimeout(1000);
  await page.getByText('Gəlir', { exact: true }).first().click().catch(() => {});
  await page.waitForTimeout(1000);
  const read = () =>
    page.evaluate(() => {
      const all = [...document.querySelectorAll('div, section')];
      const box = all.filter((el) => /Satış xülasəsi/.test(el.textContent) && /Canlı maya|maya/.test(el.textContent));
      const smallest = box.sort((a, b) => a.textContent.length - b.textContent.length)[0];
      return smallest ? smallest.innerText.replace(/\n+/g, ' | ').slice(0, 900) : null;
    });
  console.log('proto summary (default farm):', await read());
  const farmSelect = page.locator('select').filter({ hasText: 'Bütün bağlar' }).first();
  if (await farmSelect.count()) {
    await farmSelect.selectOption({ label: 'Bütün bağlar' }).catch(() => {});
    await page.waitForTimeout(1200);
    console.log('proto summary (Bütün bağlar):', await read());
  } else console.log('no farm select with «Bütün bağlar» found');
} finally {
  await browser.close();
}
