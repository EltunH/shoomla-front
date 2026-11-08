// Gate F1 prototype: Məsrəf row «Ödə» (Quba Bağı, row of argv[3] or the first payable row): head, intro, amount, min
// date; an amount over the record remaining (over-max text); «Çıxar» (title, intro, amount, min date after the toggle).
// Usage: node scripts/parity/fin-m/gate-f1/proto-record.mjs [width] [docNo] [over amount]
import { chromium, openFin } from '../../fin-a/lib.mjs';
import { card, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const doc = process.argv[3];
const over = process.argv[4];
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const brief = (c) => c && { title: c.title?.split(' | ')[0], intro: c.intro?.split(' | ')[0], amount: c.amountInput, min: c.dateMin, over: c.over, picks: c.text.filter((t) => /SEÇİLİB|^Seç$|^Çıxar$|^(MS|MA|Sİ)-/.test(t)) };
try {
  const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
  const table = p.locator('main table').first();
  const rows = table.locator('tr', { has: p.getByRole('button', { name: 'Ödə', exact: true }) });
  show('rows with Ödə', await rows.evaluateAll((r) => r.slice(0, 15).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 90))));
  const row = doc ? rows.filter({ hasText: doc }).first() : rows.first();
  await row.getByRole('button', { name: 'Ödə', exact: true }).click();
  await wait(p);
  show('R1 record pay', brief(await card(p)));
  if (over) {
    const amt = p.locator('input[type="number"]').first();
    await amt.fill(over);
    await amt.blur();
    await wait(p, 300);
    show(`R2 amount ${over}`, brief(await card(p)));
  }
  await p.getByRole('button', { name: 'Çıxar', exact: true }).first().click();
  await wait(p);
  show('R3 after Çıxar', brief(await card(p)));
} finally {
  await browser.close();
}
