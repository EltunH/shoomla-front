// FF1 own live run, app side (inventory docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md, B-1 .. B-10, FF-h-1
// alerts). Mock (http://localhost:5173): Sahib, Maliyyə → Kassa → «Verəcək — kənar»; the party-less state is seeded into
// the page's own mock db (the module URL the page loaded, from the resource timing list) like `seed()` of
// src/test/ff1KassaNoParty.test.tsx, then in-app navigation only. Measures with scripts/parity/ff/ff1-lib.mjs so the
// lines compare with ff1-proto.mjs. Real backend (http://localhost:5180): one Owner login, in-app navigation only.
// Usage: FF1_SHOT_DIR=<dir outside the repo> node scripts/parity/ff/ff1-app.mjs [mock|backend] > <out outside the repo>
import { go, open, pickFarm, show, toastAfter, tr, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { cardText, rowList, rowMeasure } from './ff1-lib.mjs';

const mode = process.argv[2] ?? 'mock';
const SHOTS = process.env.FF1_SHOT_DIR;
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
// The resource timing buffer (250 by default) would drop the mock modules' URLs in the dev server's module flood.
const INIT = () => performance.setResourceTimingBufferSize(10000);

/** Seed party-less OWED CAPEX events into the page's mock db (the instance the MSW worker handlers read). */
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
        event({
          farmId,
          docNo,
          kind: 'CAPEX',
          categoryId: 'fc-f1-well-water',
          amount,
          payment: 'OWED',
          partyId: null,
          note: `Tara alışı (${docNo})`,
          assignedById: 'emp-f1-1',
        }),
      ),
      ...db.financeEvents,
    ];
    return { dbUrl, finUrl, events: db.financeEvents.length };
  }, rows);

const section = (p) => p.locator('section', { has: p.getByRole('heading', { name: new RegExp(`^${tr('finance.balances.payableTitle')}`) }) });
/** Kassa by in-app navigation (away first so the queries mount again), then the payables section. */
const kassa = async (p, tag) => {
  await go(p, '/');
  await go(p, '/finance?tab=cash');
  await wait(p, 600);
  show(`${tag} card`, await p.evaluate(cardText, CARD));
  await p.getByRole('button', { name: new RegExp(`^${CARD}`) }).first().click();
  await wait(p, 1200);
};
const lineCount = (p) => section(p).getByText(LINE, { exact: true }).count();
const measure = async (p, tag) => {
  const rows = await p.evaluate(rowList, LINE);
  show(`${tag} rows (last 4)`, Array.isArray(rows) ? rows.slice(-4) : rows);
  show(`${tag} line`, await p.evaluate(rowMeasure, { name: LINE }));
  const prev = Array.isArray(rows) && rows.length > 1 ? rows.at(-2).split(' | ')[0] : null;
  if (prev) show(`${tag} party row «${prev}»`, await p.evaluate(rowMeasure, { name: prev }));
  show(`${tag} empty text shown`, await section(p).getByText(tr('finance.balances.payableEmpty')).count());
  show(`${tag} overflow`, await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
};

try {
  if (mode === 'mock') {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
    const alertBodies = [];
    p.on('response', async (r) => {
      const u = new URL(r.url());
      if (!u.pathname.startsWith('/v1/alerts')) return;
      const text = await r.text().catch(() => '');
      alertBodies.push(`${r.status()} ${u.pathname}${u.search} debt_due_today_in=${(text.match(/debt_due_today_in/g) ?? []).length} "balance"=${(text.match(/"balance"/g) ?? []).length}`);
    });

    await step('A alerts (FF-h-1)', async () => {
      await go(p, '/alerts');
      await wait(p, 1200);
      const lines = (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter((t) => /alacaq|qalıq borc|bu gün/i.test(t));
      show('A alert lines (alacaq / qalıq borc / bu gün)', lines.slice(0, 12));
      show('A /v1/alerts answers', alertBodies);
    });

    let before = null;
    await step('K0 before (B-2)', async () => {
      await kassa(p, 'K0');
      show('K0 line count', await lineCount(p));
      show('K0 rows (last 3)', (await p.evaluate(rowList, 'AgroKimya MMC')));
      before = await p.evaluate(cardText, CARD);
    });

    await step('S seed f1 TA-201 900 (B-8)', async () => {
      show('S seed', await seed(p, [['f1', 'TA-201', 900]]));
      // A direct db write invalidates no query: wait out the 30 s staleTime (queryClient.ts STALE_MS) first.
      await wait(p, 31_000);
      await kassa(p, 'K1');
      show('K1 line count', await lineCount(p));
      show('K1 card before → after', `${before} → ${await p.evaluate(cardText, CARD)}`);
      await measure(p, 'K1-1280');
      await p.screenshot({ path: `${SHOTS}/ff1-app-mock-1280.png`, fullPage: true });
    });

    await step('C chips (B-4, B-5)', async () => {
      const chips = await section(p).locator('button[aria-pressed]').allInnerTexts();
      show('C chips', chips);
      const other = chips.find((c) => /İşçi/.test(c)) ?? chips.find((c) => c === 'Müştəri');
      await section(p).getByRole('button', { name: other, exact: true }).click();
      await wait(p, 900);
      show(`C «${other}» line count`, await lineCount(p));
      await section(p).getByRole('button', { name: 'Təchizatçı', exact: true }).click();
      await wait(p, 900);
      show('C «Təchizatçı» line count', await lineCount(p));
      show('C «Təchizatçı» line', await p.evaluate(rowMeasure, { name: LINE }).then((m) => m.position));
      await section(p).getByRole('button', { name: tr('finance.cashbook.all'), exact: true }).click();
      await wait(p, 900);
      show('C «Hamısı» line count', await lineCount(p));
    });

    await step('D sort date + range (B-7)', async () => {
      await section(p).getByRole('button', { name: tr('finance.balances.sort.date'), exact: true }).click();
      await wait(p, 900);
      show('D sort date line position', (await p.evaluate(rowMeasure, { name: LINE })).position);
      await section(p).getByLabel(tr('finance.balances.from')).fill('2026-01-01');
      await wait(p, 900);
      show('D range line position', (await p.evaluate(rowMeasure, { name: LINE })).position);
      show('D range band', await section(p).locator('.bg-warning-tint').innerText().catch(() => 'none'));
      await section(p).getByRole('button', { name: tr('finance.balances.sort.amount'), exact: true }).click();
      await section(p).getByRole('button', { name: tr('finance.balances.clearRange') }).click();
      await wait(p, 600);
    });

    await step('P phone 390', async () => {
      await p.setViewportSize({ width: 390, height: 900 });
      await wait(p, 800);
      await measure(p, 'K1-390');
      await p.screenshot({ path: `${SHOTS}/ff1-app-mock-390.png`, fullPage: true });
      await p.setViewportSize({ width: 1280, height: 900 });
      await wait(p, 600);
    });

    await step('F party fix (B-9)', async () => {
      show('F Kassa before: card', await p.evaluate(cardText, CARD));
      show('F Box Pak MMC before', await p.evaluate(rowMeasure, { name: 'Box Pak MMC' }).then((m) => m.amount));
      await go(p, '/finance?tab=capex');
      await wait(p, 900);
      await p.getByRole('button', { name: /TA-201/ }).first().click();
      await wait(p, 900);
      const d = p.locator('[role="dialog"]').last();
      show('F detail has picker', await d.getByText(tr('finance.expenseDetail.partyFix.title')).count());
      await d.getByPlaceholder(tr('finance.expenseDetail.partyFix.placeholder')).click();
      await wait(p, 500);
      // A supplier that has a payable row (Box Pak MMC) so its row amount can be read before and after.
      const option = p.getByRole('option', { name: 'Box Pak MMC' }).first();
      const name = (await option.innerText()).trim();
      show('F picked', name);
      await option.click();
      await d.getByRole('button', { name: tr('finance.expenseDetail.partyFix.save') }).click();
      show('F toast', await toastAfter(p));
      await p.keyboard.press('Escape');
      await wait(p, 500);
      await kassa(p, 'K2');
      show('K2 line count', await lineCount(p));
      show(`K2 «${name}» row`, await p.evaluate(rowMeasure, { name }).then((m) => `${m.amount} · ${m.position}`));
      // Again after the staleTime, in case the PATCH invalidated nothing.
      await wait(p, 31_000);
      await kassa(p, 'K3');
      show('K3 line count', await lineCount(p));
      show(`K3 «${name}» row`, await p.evaluate(rowMeasure, { name }).then((m) => `${m.amount} · ${m.position}`));
    });
    show('mock writes', log.writes);
    show('mock /v1>=400', log.bad);
    show('mock console errors', log.errors);
    await p.context().close();

    await step('B all orchards (B-10)', async () => {
      const { page: q, log: qlog } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
      await pickFarm(q, 'Bütün bağlar');
      await kassa(q, 'B0');
      show('B0 line count', await lineCount(q));
      show('B seed', await seed(q, [['f1', 'TA-202', 900], ['f2', 'TA-203', 1100]]));
      await wait(q, 31_000);
      await kassa(q, 'B1');
      show('B1 line count', await lineCount(q));
      show('B1 line', await q.evaluate(rowMeasure, { name: LINE }));
      show('B /v1>=400', qlog.bad);
      await q.context().close();
    });
  }

  if (mode === 'backend') {
    // One login (the API throttles it), then client-side navigation only (a reload ends the session, BR-02).
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p = await context.newPage();
    const reads = [];
    const bad = [];
    const errors = [];
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
    p.on('response', async (r) => {
      const u = new URL(r.url());
      if (!u.pathname.startsWith('/v1/')) return;
      if (u.pathname === '/v1/balances/summary' || u.pathname.startsWith('/v1/alerts')) {
        const text = await r.text().catch(() => '');
        reads.push(`${r.status()} ${u.pathname}${u.search} "balance"=${(text.match(/"balance"/g) ?? []).length} ${text.slice(0, 220)}`);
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
    await step('R Kassa', async () => {
      await kassa(p, 'R');
      show('R line count', await lineCount(p));
      show('R section text', (await section(p).innerText().catch(() => 'no section')).replace(/\n+/g, ' | ').slice(0, 400));
      show('R error boundary', await p.getByText(/Xəta baş verdi|Something went wrong/).count());
      await p.screenshot({ path: `${SHOTS}/ff1-app-backend-1280.png`, fullPage: true });
      await p.setViewportSize({ width: 390, height: 900 });
      await wait(p, 800);
      show('R 390 overflow', await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
      await p.screenshot({ path: `${SHOTS}/ff1-app-backend-390.png`, fullPage: true });
      await p.setViewportSize({ width: 1280, height: 900 });
    });
    await step('R alerts', async () => {
      await go(p, '/alerts');
      await wait(p, 1200);
    });
    show('R reads', reads);
    show('R /v1>=400', bad);
    show('R console errors', errors);
    await context.close();
  }
} finally {
  await browser.close();
}
