// Gate finance-wage-record-detail, prototype side (owner data). Opens Maliyyə › <tab> on <farm> and the record detail
// of each doc (eye «Ətraflı bax» of its row, else the row), then reads it with ./read.mjs.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-wagedetail/proto.mjs <width> <farm> <tab> <doc...>
//   e.g. 1280 "Quba Bağı" Məsrəf MS-079 MS-078 MS-111 MS-073 MS-002
import { chromium, openFin } from '../../fin-a/lib.mjs';
import { readDetail } from './read.mjs';

const [w, farm, tab, ...docs] = process.argv.slice(2);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openFin(browser, Number(w), { tab, farm });
  for (const doc of docs) {
    if (doc === 'ROWS') {
      show('rows', await p.locator('main tr').evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 70))));
      continue;
    }
    const row = p.locator('main tr', { hasText: doc }).first();
    if (!(await row.count())) {
      show(`${doc} row`, 'not found');
      continue;
    }
    await row.scrollIntoViewIfNeeded();
    const eye = row.locator('button[title="Ətraflı bax"]');
    if (await eye.count()) await eye.first().click();
    else await row.click();
    await p.waitForTimeout(600);
    show(`${doc} detail`, await readDetail(p));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
    await p.waitForTimeout(300);
  }
} finally {
  await browser.close();
}
