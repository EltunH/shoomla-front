// OA5 own live run, app side (inventory docs/inventory/drafts/oa5-noparty-last-date.md, O5-1 .. O5-6). Mock only
// (http://localhost:5173; the real backend has no /balances/summary, 422, OA2). Sahib: party-less credit purchases
// seeded into the page's own mock db with dates (f1 2026-11-10 and 2026-11-20 open, f1 2026-11-28 paid, f2 2026-11-05
// open), then Kassa «Verəcək — kənar» on f1 (one Σ line, «son hərəkət —») and on «Bütün bağlar» (a line per orchard
// with its own date) at 1280 and 390, measured with scripts/parity/ff/ff1-lib.mjs as in oa2-app.mjs.
// Usage: node scripts/parity/oa/oa5-app.mjs > scripts/parity/oa/out/oa5-app-mock.txt
import { go, open, pickFarm, show, tr, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { cardText, rowList, rowMeasure } from '../ff/ff1-lib.mjs';

const LINE = 'Təchizatçısız';
const CARD = 'Verəcək — kənar';
const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const INIT = () => performance.setResourceTimingBufferSize(10000);
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const seed = (p, rows) =>
  p.evaluate(async (list) => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const dbUrl = names.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
    const finUrl = names.find((n) => /\/src\/mocks\/finance\.ts(\?|$)/.test(n));
    if (!dbUrl || !finUrl) return { dbUrl, finUrl, error: 'module url not listed' };
    const { db } = await import(dbUrl);
    const { event } = await import(finUrl);
    db.financeEvents = [
      ...list.map(([farmId, docNo, amount, businessDate, payment]) =>
        event({ farmId, docNo, kind: 'CAPEX', categoryId: 'fc-f1-well-water', amount, payment, partyId: null, businessDate, note: `Tara alışı (${docNo})`, assignedById: 'emp-f1-1' }),
      ),
      ...db.financeEvents,
    ];
    return { events: db.financeEvents.length };
  }, rows);

const section = (p) => p.locator('section', { has: p.getByRole('heading', { name: new RegExp(`^${tr('finance.balances.payableTitle')}`) }) });
const kassa = async (p, tag) => {
  await go(p, '/');
  await go(p, '/finance?tab=cash');
  await wait(p, 900);
  show(`${tag} card`, await p.evaluate(cardText, CARD));
  await p.getByRole('button', { name: new RegExp(`^${CARD}`) }).first().click();
  await wait(p, 1200);
};
const measure = async (p, tag) => {
  const rows = await p.evaluate(rowList, LINE);
  show(`${tag} rows (last 3)`, Array.isArray(rows) ? rows.slice(-3) : rows);
  show(`${tag} line count`, await section(p).getByText(LINE, { exact: true }).count());
  show(`${tag} line Quba`, await p.evaluate(rowMeasure, { name: LINE, subRe: 'Quba' }));
  show(`${tag} line Şamaxı`, await p.evaluate(rowMeasure, { name: LINE, subRe: 'Şamaxı' }));
  const prev = Array.isArray(rows) && rows.length > 2 ? rows.at(-3).split(' | ')[0] : null;
  if (prev) show(`${tag} party row «${prev}»`, await p.evaluate(rowMeasure, { name: prev }));
  show(`${tag} overflow`, await overflow(p));
};

try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
  await step('S seed', async () => {
    show('S seed', await seed(p, [
      ['f1', 'TA-511', 400, '2026-11-10', 'OWED'],
      ['f1', 'TA-512', 500, '2026-11-20', 'OWED'],
      ['f1', 'TA-513', 700, '2026-11-28', 'PAID'],
      ['f2', 'TA-514', 1_100, '2026-11-05', 'OWED'],
    ]));
    await wait(p, 31_000); // the 30 s staleTime: a direct db write invalidates no query
  });
  await step('K1 f1', async () => {
    await kassa(p, 'K1 f1');
    show('K1 f1 line', await p.evaluate(rowMeasure, { name: LINE }));
    show('K1 f1 line count', await section(p).getByText(LINE, { exact: true }).count());
  });
  await step('A all 1280', async () => {
    await pickFarm(p, 'Bütün bağlar');
    await kassa(p, 'A all 1280');
    await measure(p, 'A all 1280');
  });
  await step('A all 390', async () => {
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 900);
    await measure(p, 'A all 390');
  });
  show('mock /v1>=400', log.bad);
  show('mock console errors', log.errors);
  await p.context().close();
} finally {
  await browser.close();
}
