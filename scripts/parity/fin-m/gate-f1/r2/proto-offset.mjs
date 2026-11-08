// Gate F1 round 2 (prototype), G-3 state: the party owes less than the record remains. Owner data changed in memory:
// a nisyə sale GS-998 of <amount> ₼ (default 300) to «Həmyəlidən gələnlər 4 nəfər» (f1), so its payable nets down;
// then Məsrəf row «Ödə» on MS-015 (remaining 90) and pick toggles. Reads the head, amount and over-max text.
// Usage: node scripts/parity/fin-m/gate-f1/r2/proto-offset.mjs [width] [amount] [steps: pick:<docNo> | fill:<n>]
import { chromium, openFin } from '../../../fin-a/lib.mjs';
import { card, show } from '../lib.mjs';

const [w = '1280', amount = '300', ...steps] = process.argv.slice(2);
const PARTY = 'Həmyəlidən gələnlər 4 nəfər';
const mutate = (u) => {
  const gs = u.userFin.find((r) => r.docNo === 'GS-034');
  u.userFin.unshift({ ...gs, id: 'fg-gate-998', docNo: 'GS-998', party: PARTY, farm: 'f1', kassa: 'f1', amount: Number(amount), qty: 100, price: Number(amount) / 100, isExport: false, dest: null, dueDate: null, date: '2026-07-08' });
};
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const brief = (c) =>
  c && {
    title: c.title?.split(' | ')[0],
    intro: c.intro?.split(' | ')[0],
    amount: c.amountInput,
    over: c.over,
    picks: c.text.filter((t) => /SEÇİLİB|^Seç$|^Çıxar$|^(MS|MA|Sİ)-\d+$|₼$/.test(t)).join(' '),
  };
try {
  const p = await openFin(browser, Number(w), { tab: 'Məsrəf', farm: 'Quba Bağı', mutate });
  const row = p.locator('main table').first().locator('tr', { hasText: 'MS-015' }).first();
  show('row', (await row.innerText()).replace(/\s+/g, ' ').slice(0, 160));
  await row.getByRole('button', { name: 'Ödə', exact: true }).click();
  await wait(p);
  show('O0 open', brief(await card(p)));
  for (const [i, step] of steps.entries()) {
    if (step.startsWith('pick:')) {
      const rows = await p.locator('div', { hasText: step.slice(5) }).filter({ has: p.getByRole('button', { name: /^(Seç|Çıxar)$/ }) }).all();
      let target = null;
      for (const r of rows) if ((await r.getByRole('button', { name: /^(Seç|Çıxar)$/ }).count()) === 1) target = r;
      await target.getByRole('button', { name: /^(Seç|Çıxar)$/ }).click();
    }
    if (step.startsWith('fill:')) {
      const amt = p.locator('input[type="number"]').first();
      await amt.fill(step.slice(5));
      await amt.blur();
    }
    await wait(p);
    show(`O${i + 1} ${step}`, brief(await card(p)));
  }
} finally {
  await browser.close();
}
