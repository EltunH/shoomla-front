// Gate finance-wage-record-detail, app side (MSW mock). Logs in, opens /finance › <tab> and the record detail of each
// doc by its «{doc} — ətraflı bax» button, then reads it with ./read.mjs. ROWS lists the rows' first 70 chars.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-wagedetail/app.mjs
//          <width> <email> <tab label | url key opex/capex/income/cash> <doc...>
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { readDetail } from './read.mjs';

const [w, email, tab, ...docs] = process.argv.slice(2);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const key = /^[a-z]+$/.test(tab);
  const p = await openApp(browser, Number(w), email, key ? `/finance?tab=${tab}` : '/finance');
  if (!key) await p.getByRole('tab', { name: new RegExp(tab) }).or(p.getByRole('button', { name: new RegExp(`^${tab}`) })).first().click();
  await p.waitForTimeout(1500);
  for (const doc of docs) {
    if (doc === 'ROWS') {
      show('rows', await p.locator('main tr, main li').evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 70))));
      continue;
    }
    const btn = p.getByRole('button', { name: `${doc} — ətraflı bax` }).first();
    if (!(await btn.count())) {
      show(`${doc} row`, 'not found');
      continue;
    }
    await btn.click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(700);
    show(`${doc} detail`, await readDetail(p));
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).last().click();
    await p.waitForTimeout(300);
  }
} finally {
  await browser.close();
}
