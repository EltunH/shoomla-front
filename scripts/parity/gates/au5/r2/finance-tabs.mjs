// Gate AU5 round 2: readers of the changed finance mock (515787d3 changed only `financeSearchRows`, read by the search
// handler alone). The Maliyyə tabs for the Sahib (Quba, Şamaxı, «Bütün bağlar») and «bos» (Test Bağı, «Bütün bağlar»):
// per tab the document lines, the first three, the visible boxes, console errors and 4xx answers.
// Usage: node scripts/parity/gates/au5/r2/finance-tabs.mjs [width] > <scratch>/finance-tabs-<width>.txt
import { go, open, pickFarm, show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (t) => t.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const TABS = ['income', 'opex', 'capex', 'cash'];
for (const [who, email, farms] of [
  ['sahib', 'sahib@shoomla.az', ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar']],
  ['bos', 'bos@shoomla.az', ['Test Bağı', 'Bütün bağlar']],
]) {
  try {
    const { page: p, log } = await open(browser, { email, width });
    for (const farm of farms) {
      await pickFarm(p, farm);
      for (const tab of TABS) {
        await go(p, `/finance?tab=${tab}`);
        await wait(p, 500);
        const lines = (await p.locator('main').innerText()).split('\n').map(clean).filter((l) => /^[A-ZƏÜÖĞÇŞİ]{1,3}-\d+/.test(l));
        const empty = await p.locator('main').getByText(/Hələ .*yoxdur|Qeyd yoxdur|tapılmadı/).count();
        show(`${who} ${farm} ${tab}`, { lines: lines.length, first: lines.slice(0, 3), emptyTexts: empty });
      }
    }
    show(`${who} console errors / 4xx`, [log.errors.filter((e) => !/auth\/refresh|401/.test(e)), log.bad.filter((b) => !/auth\/refresh/.test(b))]);
    await p.context().close();
  } catch (e) {
    console.log(`${who} ERR`, String(e).slice(0, 400));
  }
}
await browser.close();
