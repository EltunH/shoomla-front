// Gate finance-wage-record-detail round 2: monthly staff on a wage line. Gives the seed line Sİ-001 two monthly staff in
// the page's own MSW db (dynamic import of /src/mocks/db.ts), then opens MS-021 from the Məsrəf list and reads the
// labour box (G-5), the author (G-1), the title case (G-2) and the gender (G-3).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-wagedetail/r2-monthly.mjs [width]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { readDetail } from './read.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance?tab=opex');
  await p.waitForTimeout(1200);
  show('seed', await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url);
    const e = db.workEntries.find((x) => x.docNo === 'Sİ-001');
    e.staffIds = ['emp-f1-1', 'emp-f1-2'];
    return { id: e.id, crew: e.crew.length, staff: e.staffIds.length };
  }));
  await p.getByRole('button', { name: 'MS-021 — ətraflı bax' }).first().click();
  await p.waitForTimeout(1000);
  const d = await readDetail(p);
  show('MS-021 with staff', { box: d.box, date: d.lines.find((l) => l.k === 'Yaranma tarixi')?.v, labour: d.labour });
} finally {
  await browser.close();
}
