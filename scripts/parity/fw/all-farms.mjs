// A3-rest FW-01a on the app: Sahə işləri under «Bütün bağlar» (journal rows of every orchard, counter, kvartal options).
// Prototype side: map wiki/prototype/Field Work Journal Logic.md §8 and its live checks (56 rows, 13 kvartal options).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/all-farms.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  await p.waitForTimeout(800);
  // The header farm picker: choose «Bütün bağlar».
  await p.getByRole('combobox').first().selectOption({ label: 'Bütün bağlar' }).catch(async () => {
    await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await p.getByText('Bütün bağlar', { exact: true }).first().click();
  });
  await p.waitForTimeout(1500);
  show('A1 counter', await p.locator('main').getByText(/ qeyd$/).allInnerTexts());
  await p.getByRole('button', { name: 'Təmizlə' }).first().click().catch(() => {});
  await p.waitForTimeout(800);
  show('A2 rows', await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((r) => r.innerText.split('\n')[0]).slice(0, 40)));
  show('A3 kvartal options', await p.evaluate(() => [...(document.querySelector('select[aria-label="Bütün kvartallar"]')?.options ?? [])].map((o) => `${o.text} = ${o.value}`)));
} finally {
  await browser.close();
}
