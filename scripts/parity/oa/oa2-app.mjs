// OA2 own live run, app side (inventory docs/inventory/drafts/oa2-kassa-dashboard.md, O2-1 .. O2-10). Mock
// (http://localhost:5173): Sahib; the dashboard «Verəcək» card and «Olacaq pul» before and after party-less credit
// purchases seeded into the page's own mock db (900 qəpik on f1, 1 100 on f2, like src/test/oa2KassaDashboardNoParty),
// then «Bütün bağlar»: the dashboard and the Kassa «Təchizatçısız» lines at 1280 and 390, measured with
// scripts/parity/ff/ff1-lib.mjs so they compare with scripts/parity/oa/oa2-proto.mjs. Real backend
// (http://localhost:5180): one Owner login, in-app navigation only.
// Usage: node scripts/parity/oa/oa2-app.mjs [mock|backend] > scripts/parity/oa/out/oa2-app-<mode>.txt
import { go, open, pickFarm, show, tr, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { cardText, rowList, rowMeasure } from '../ff/ff1-lib.mjs';

const mode = process.argv[2] ?? 'mock';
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
      ...list.map(([farmId, docNo, amount]) =>
        event({ farmId, docNo, kind: 'CAPEX', categoryId: 'fc-f1-well-water', amount, payment: 'OWED', partyId: null, note: `Tara alışı (${docNo})`, assignedById: 'emp-f1-1' }),
      ),
      ...db.financeEvents,
    ];
    return { events: db.financeEvents.length };
  }, rows);

const section = (p) => p.locator('section', { has: p.getByRole('heading', { name: new RegExp(`^${tr('finance.balances.payableTitle')}`) }) });
const dash = async (p, tag) => {
  await go(p, '/finance?tab=cash');
  await go(p, '/');
  await wait(p, 1500);
  const card = p.getByRole('link', { name: /^Verəcək/ }).first();
  show(`${tag} dashboard Verəcək`, (await card.innerText().catch(() => 'none')).replace(/\n+/g, ' | '));
  show(`${tag} dashboard Olacaq`, await p.evaluate(() => {
    const t = (document.querySelector('main') ?? document.body).innerText.split('\n').map((x) => x.trim()).filter(Boolean);
    const i = t.findIndex((x) => /^Olacaq pul/.test(x));
    return i < 0 ? null : t.slice(i, i + 3);
  }));
};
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
  show(`${tag} rows (last 4)`, Array.isArray(rows) ? rows.slice(-4) : rows);
  show(`${tag} line count`, await section(p).getByText(LINE, { exact: true }).count());
  show(`${tag} line Quba`, await p.evaluate(rowMeasure, { name: LINE, subRe: 'Quba' }));
  show(`${tag} line Şamaxı`, await p.evaluate(rowMeasure, { name: LINE, subRe: 'Şamaxı' }));
  const prev = Array.isArray(rows) && rows.length > 2 ? rows.at(-3).split(' | ')[0] : null;
  if (prev) show(`${tag} party row «${prev}»`, await p.evaluate(rowMeasure, { name: prev }));
  show(`${tag} overflow`, await overflow(p));
};

try {
  if (mode === 'mock') {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
    await step('D0 before f1', () => dash(p, 'D0 f1'));
    await step('S seed', async () => {
      show('S seed', await seed(p, [['f1', 'TA-401', 900], ['f2', 'TA-402', 1_100]]));
      await wait(p, 31_000); // the 30 s staleTime: a direct db write invalidates no query
    });
    await step('D1 after f1', () => dash(p, 'D1 f1'));
    await step('K1 f1', async () => {
      await kassa(p, 'K1 f1');
      show('K1 f1 line', await p.evaluate(rowMeasure, { name: LINE }));
    });
    await step('A all 1280', async () => {
      await pickFarm(p, 'Bütün bağlar');
      await dash(p, 'A all');
      await kassa(p, 'A all 1280');
      await measure(p, 'A all 1280');
    });
    await step('C chips', async () => {
      const chips = await section(p).locator('button[aria-pressed]').allInnerTexts();
      show('C chips', chips);
      const other = chips.find((c) => /İşçi/.test(c)) ?? chips.find((c) => c === 'Müştəri');
      await section(p).getByRole('button', { name: other, exact: true }).click();
      await wait(p, 900);
      show(`C «${other}» line count`, await section(p).getByText(LINE, { exact: true }).count());
      await section(p).getByRole('button', { name: 'Təchizatçı', exact: true }).click().catch(() => show('C no «Təchizatçı» chip', true));
      await wait(p, 900);
      show('C «Təchizatçı» line count', await section(p).getByText(LINE, { exact: true }).count());
      await section(p).getByRole('button', { name: tr('finance.cashbook.all'), exact: true }).click();
      await wait(p, 900);
      show('C «Hamısı» line count', await section(p).getByText(LINE, { exact: true }).count());
    });
    await step('A all 390', async () => {
      await p.setViewportSize({ width: 390, height: 900 });
      await wait(p, 900);
      await measure(p, 'A all 390');
      await dash(p, 'A all 390');
      show('A all 390 dashboard overflow', await overflow(p));
    });
    show('mock /v1>=400', log.bad);
    show('mock console errors', log.errors);
    await p.context().close();
  }

  if (mode === 'backend') {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p = await context.newPage();
    const reads = [];
    const bad = [];
    const errors = [];
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
    p.on('response', async (r) => {
      const u = new URL(r.url());
      if (!u.pathname.startsWith('/v1/')) return;
      if (u.pathname === '/v1/balances/summary' || u.pathname === '/v1/dashboard/summary') {
        const text = await r.text().catch(() => '');
        const payable = text.match(/"payable":\{[^}]*\}/)?.[0] ?? '';
        reads.push(`${r.status()} ${u.pathname}${u.search} ${payable || text.slice(0, 160)}`);
      }
      if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
    });
    await p.goto('http://localhost:5180/login');
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
    await p.waitForLoadState('networkidle');
    await wait(p, 900);
    p.on('load', () => console.log(`RELOAD (session lost): ${p.url()}`));
    await step('R dashboard', () => dash(p, 'R'));
    await step('R Kassa', async () => {
      await kassa(p, 'R');
      show('R line count', await section(p).getByText(LINE, { exact: true }).count());
      show('R error boundary', await p.getByText(/Xəta baş verdi|Something went wrong/).count());
    });
    await step('R all', async () => {
      await pickFarm(p, 'Bütün bağlar');
      await dash(p, 'R all');
      await kassa(p, 'R all');
      show('R all line count', await section(p).getByText(LINE, { exact: true }).count());
      await p.setViewportSize({ width: 390, height: 900 });
      await wait(p, 800);
      show('R all 390 overflow', await overflow(p));
      await p.setViewportSize({ width: 1280, height: 900 });
    });
    show('R reads', reads);
    show('R /v1>=400', bad);
    show('R console errors', errors);
    await context.close();
  }
} finally {
  await browser.close();
}
