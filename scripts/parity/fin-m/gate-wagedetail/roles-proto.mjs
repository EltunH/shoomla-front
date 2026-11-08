// Gate finance-wage-record-detail: which prototype logins reach Maliyyə › Məsrəf and a wage record detail.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-wagedetail/roles-proto.mjs
import { chromium, openFin, LOGINS } from '../../fin-a/lib.mjs';
import { readDetail } from './read.mjs';
const browser = await chromium.launch();
const cases = [['muhasib', 'Quba Bağı', 'MS-079'], ['operator', 'Quba Bağı', 'MS-079'], ['aqronom', 'Quba Bağı', 'MS-079'], ['muhasibQa', 'QA-SEZON', 'MS-104'], ['baxis', 'QA-SEZON', 'MS-104']];
try {
  for (const [who, farm, doc] of cases) {
    const p = await openFin(browser, 1280, { email: LOGINS[who], tab: 'Məsrəf', farm }).catch((e) => { console.log(who, 'open failed', e.message.slice(0, 120)); return null; });
    if (!p) continue;
    const nav = await p.locator('.agri-nav').allInnerTexts();
    const row = p.locator('main tr', { hasText: doc }).first();
    if (!(await row.count())) { console.log(who, 'no row', JSON.stringify(nav.map((x) => x.trim()).slice(0, 14))); await p.context().close(); continue; }
    const eye = row.locator('button[title="Ətraflı bax"]');
    if (await eye.count()) await eye.first().click(); else await row.click();
    await p.waitForTimeout(600);
    const d = await readDetail(p);
    console.log(who, JSON.stringify({ lines: d?.lines, edit: d?.edit, noEdit: d?.noEdit?.t, labour: d?.labour?.lines.map((x) => x.t) }));
    await p.context().close();
  }
} finally {
  await browser.close();
}
