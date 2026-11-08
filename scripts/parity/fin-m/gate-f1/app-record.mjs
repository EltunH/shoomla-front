// Gate F1 app: Məsrəf row «Ödə» on MS-004 (head, intro, amount, over-max at 700 / party owed + 1), then «Çıxar».
// Usage: node scripts/parity/fin-m/gate-f1/app-record.mjs [width] [docNo] [over amount] [offset]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { card, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const doc = process.argv[3] ?? 'MS-004';
const over = process.argv[4] ?? '700';
// `offset`: a 200 ₼ nisyə sale to the same supplier (pty-s-02, f1) so the party owes less than the record (P:9152 min).
const offset = process.argv[5] === 'offset';
const browser = await chromium.launch();
const wait = (p, ms = 900) => p.waitForTimeout(ms);
const brief = (c) => c && { title: c.title?.split(' | ')[0], intro: c.intro?.split(' | ')[0], amount: c.amountInput, min: c.dateMin, text: c.text.filter((t) => /Artıq|artıq|SEÇİLİB|Seçilib|Seç|Çıxar|MS-|MA-/.test(t)) };
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', offset ? '/finance?tab=cash' : '/finance?tab=opex');
  await wait(p, 1500);
  if (offset) {
    show('seed', await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      const gs = db.financeEvents.find((e) => e.docNo === 'GS-002');
      db.financeEvents = [...db.financeEvents, { ...gs, id: 'ev-gs-098', docNo: 'GS-098', partyId: 'pty-s-02', amount: 20_000, dueDate: null }];
      return db.financeEvents.length;
    }));
    // SPA tab switch, not a reload: a reload would seed the db again
    await p.getByText('Məsrəf', { exact: true }).first().click();
    await wait(p, 1500);
  }
  const row = p.locator('tr', { hasText: doc }).first();
  await row.getByRole('button', { name: /^Ödə — / }).click();
  await wait(p, 1500);
  const c = await card(p);
  show('R1 record pay', brief(c));
  const amt = p.getByLabel(/^Məbləğ/);
  await amt.fill(over);
  await wait(p, 1500);
  show(`R2 amount ${over}`, (await card(p))?.text.filter((t) => /Əminsinizsə|artıq|Artıq/.test(t)));
  await amt.fill('600');
  await wait(p, 900);
  await p.getByRole('button', { name: 'Çıxar' }).first().click();
  await wait(p, 1500);
  show('R3 after Çıxar', brief(await card(p)));
} finally {
  await browser.close();
}
