// Gate R1 round 2: the column sort on a list longer than one page, after the list order became the creation order (G-6).
// Adds 17 customers «Z01…Z17», then «Aaa Son» (22 rows on Quba Bağı), then reads the rows, «AD ↑» and «Daha çox
// göstər». The prototype has no paging: its sort runs over every row (P:10054-10059). In-page MSW db only.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/shell/gate-r1/r2/paged.mjs
import { chromium, openApp } from '../../../a3-sz/gate-s1/lib.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const names = (p) => p.locator('main table:visible tbody tr td:first-child').allInnerTexts();
try {
  const p = await openApp(browser, 1280, 'sahib@shoomla.az', '/registry/customers');
  await p.locator('main table tbody tr').first().waitFor({ timeout: 15000 });
  const add = [...Array.from({ length: 17 }, (_, i) => `Z${String(i + 1).padStart(2, '0')}`), 'Aaa Son'];
  for (const name of add) {
    await p.getByRole('button', { name: 'Yeni müştəri' }).first().click();
    await p.waitForTimeout(300);
    await p.locator('[role="dialog"]').getByLabel(/^Ad/).first().fill(name);
    await p.locator('[role="dialog"]').getByRole('button', { name: 'Əlavə et', exact: true }).click();
    await p.waitForTimeout(600);
  }
  const more = p.getByRole('button', { name: 'Daha çox göstər' });
  show('rows shown / load more', { rows: (await names(p)).length, more: await more.count(), sub: (await p.locator('main').innerText()).split('\n').find((l) => /qeyd/.test(l)) });
  await p.locator('main table:visible thead th').first().click({ position: { x: 4, y: 4 } });
  await p.waitForTimeout(300);
  show('AD ↑ first 3 / last', { first: (await names(p)).slice(0, 3), last: (await names(p)).at(-1) });
  if (await more.count()) {
    await more.click();
    await p.waitForTimeout(800);
    show('AD ↑ after load more', { rows: (await names(p)).length, first: (await names(p)).slice(0, 3) });
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 500));
}
await browser.close();
