// Gate F1 round 2 (prototype): Məsrəf row «Ödə» of a record (Quba Bağı), then a sequence of pick toggles / amounts,
// reading title, intro, amount, min date and the over-max text after each step (P:9152, P:16012-16018, P:16258-16266).
// Usage: node scripts/parity/fin-m/gate-f1/r2/proto-picks.mjs <width> <docNo> [steps...]
//   steps: pick:<docNo> (Seç / Çıxar in that pick row)  fill:<amount>
import { chromium, openFin } from '../../../fin-a/lib.mjs';
import { card, show } from '../lib.mjs';

const [w = '1280', doc = 'MS-015', ...steps] = process.argv.slice(2);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const brief = (c) =>
  c && {
    title: c.title?.split(' | ')[0],
    intro: c.intro?.split(' | ')[0],
    amount: c.amountInput,
    min: c.dateMin,
    over: c.over,
    picks: c.text.filter((t) => /SEÇİLİB|^Seç$|^Çıxar$|^(MS|MA|Sİ)-\d+$|₼$/.test(t)).join(' '),
  };
try {
  const p = await openFin(browser, Number(w), { tab: 'Məsrəf', farm: 'Quba Bağı' });
  const row = p.locator('main table').first().locator('tr', { hasText: doc }).first();
  await row.getByRole('button', { name: 'Ödə', exact: true }).click();
  await wait(p);
  show('P0 open', brief(await card(p)));
  for (const [i, step] of steps.entries()) {
    if (step.startsWith('pick:')) {
      const pr = p.locator('div', { hasText: step.slice(5) }).filter({ has: p.getByRole('button', { name: /^(Seç|Çıxar)$/ }) });
      // the innermost row holding the docNo and one toggle
      const rows = await pr.all();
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
    show(`P${i + 1} ${step}`, brief(await card(p)));
  }
} finally {
  await browser.close();
}
