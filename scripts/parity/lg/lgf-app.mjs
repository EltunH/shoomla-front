// Group LGF: the builder's own live run of docs/inventory/drafts/lgf-audit-followups.md (LGF1-1 .. LGF4-4) on the app.
// Tags: S search keys, C count, K catalogue words, X export (hint, cap toast), M money mask, R roles (report row).
// Read only on the real backend (one Sahib login, in-app navigation only, no sortable head click, no download); on the
// mock the run appends rows to the page's own mock db (the cap needs 10 001 rows) and writes one audit file.
// Usage: node scripts/parity/lg/lgf-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend)
//   part: mock (default) | backend
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'mock';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const todayDots = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
  const page = await context.newPage();
  const log = { audit: [], fields: [], exports: [], bad: [], contract: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('does not match the contract'))
      log.contract.push(m.text().split('\n')[0].slice(0, 300));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const j = await r.json().catch(() => null);
    const s = u.searchParams;
    if (u.pathname === '/v1/audit')
      log.audit.push(
        `${r.status()} q=${s.get('q') ?? '-'} qModule=${s.getAll('qModule').join(',') || '-'} qOperation=${s.getAll('qOperation').join(',') || '-'} qFrom=${s.get('qFrom') ?? '-'} qTo=${s.get('qTo') ?? '-'} n=${j?.data?.length ?? '-'} total=${j?.meta?.total ?? '-'} totalAll=${j?.meta?.totalAll ?? '-'} capped=${j?.meta?.totalAllCapped ?? '-'} ${j?.error?.code ?? ''}`.trim(),
      );
    else if (u.pathname === '/v1/audit/fields') log.fields.push(`${r.status()} n=${j?.data?.length ?? '-'}`);
    else if (u.pathname.startsWith('/v1/exports'))
      log.exports.push(
        `${r.status()} ${u.pathname} type=${s.get('type')} q=${s.get('q') ?? '-'} qModule=${s.getAll('qModule').join(',') || '-'} qOperation=${s.getAll('qOperation').join(',') || '-'} ${JSON.stringify(j?.data ?? j?.error ?? null).slice(0, 160)}`,
      );
    else if (r.status() >= 400) log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { context, page, log };
}
const settle = async (p, ms = 700) => {
  await p.waitForLoadState('networkidle');
  await wait(p, ms);
};
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await settle(p);
};
/** Runs `fn(module exports…)` in the page with the mock modules named by file (the instance the worker reads). */
const inMock = (p, files, fn, arg) =>
  p.evaluate(
    async ([files, source, arg]) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const mods = [];
      for (const file of files) {
        const url = names.find((x) => new RegExp(`/src/mocks/${file}\\.ts(\\?|$)`).test(x));
        if (!url) return { error: `no url for ${file}` };
        mods.push(await import(url));
      }
      return new Function('mods', 'arg', `return (${source})(mods, arg)`)(mods, arg);
    },
    [files, fn.toString(), arg],
  );
const countText = (p) =>
  p.locator('span').filter({ hasText: /qeyd/ }).filter({ hasText: /\// }).first().innerText();
const search = async (p, text) => {
  await p.getByRole('textbox', { name: 'jurnalda axtar — kim / modul / dəyişiklik…' }).fill(text);
  await settle(p, 900);
};
const hint = async (p) =>
  (await p.getByRole('dialog').locator('p').filter({ hasText: /sətir/ }).first().innerText()).replace(/\s+/g, ' ');
/** The window from 2020-01-01: the seed's finance rows are older than the default month. */
const wide = async (p) => {
  await p.getByLabel('Başlanğıc tarix').fill('2020-01-01');
  await settle(p, 900);
};
const firstLines = async (p, n = 3) =>
  (await p.locator('table tbody tr').allInnerTexts()).slice(0, n).map((x) => x.replace(/\s+/g, ' '));

async function mockRun() {
  // Sahib: search keys, count, catalogue words, export keys.
  const { context, page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  show('C Sahib count', await countText(p));
  show('K fields read', log.fields);
  for (const text of ['giriş', 'GİRİŞ', 'yaradıldı', 'Reyestr', 'Məsrəf', todayDots, '03.12']) {
    log.audit.length = 0;
    await search(p, text);
    show(`S «${text}» reads`, log.audit);
    show(`S «${text}» count`, await countText(p).catch(() => 'none'));
  }
  await search(p, '');
  await wide(p);
  await search(p, 'fin_event');
  show('K finance lines', await firstLines(p, 4));
  await search(p, 'Sahə işləri');
  show('K field-work lines (Sahə işləri)', await firstLines(p, 3));
  await search(p, 'giriş');
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p);
  show('X export reads (search giriş)', log.exports);
  show('X hint', await hint(p));
  await p.getByRole('button', { name: 'Ləğv et' }).click();
  await settle(p);
  // Cap: 10 001 sign-in rows in the window.
  show(
    'C seed',
    await inMock(p, ['audit', 'fixtures'], ([audit, fx]) => {
      const user = fx.USERS.find((u) => u.email === 'sahib@shoomla.az');
      for (let i = 0; i < 10001; i += 1) audit.logAudit(user, { sourceModule: 'auth', operation: 'login', diff: [] });
      return 10001;
    }),
  );
  await search(p, '');
  await p.getByRole('button', { name: '× Təmizlə' }).click();
  await settle(p, 1500);
  show('C capped count', await countText(p));
  log.exports.length = 0;
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p, 1500);
  show('X capped hint', await hint(p));
  await p.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).click();
  await settle(p, 1200);
  show('X cap toast', (await p.getByText(/sətirdən çox|sətir.*daraldın/).allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')));
  show('X download enabled again', await p.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).isEnabled());
  show('X dialog still open', await p.getByRole('dialog').count());
  show('X reads', log.exports);
  show('Sahib bad / contract', { bad: log.bad, contract: log.contract });
  await context.close();

  // Menecer: his own export row is listed (R2-2); Mühasib without money on f1: no amounts (M).
  const men = await openAs('menecer@shoomla.az');
  await go(men.page, '/audit');
  await men.page.getByRole('button', { name: 'İxrac' }).click();
  await settle(men.page);
  await men.page.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(men.page);
  await men.page.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).click();
  await settle(men.page, 1500);
  show('R Menecer top rows after export', await firstLines(men.page, 2));
  show('R Menecer count', await countText(men.page));
  await men.context.close();

  const acc = await openAs('muhasib@shoomla.az');
  await go(acc.page, '/audit');
  await wide(acc.page);
  await search(acc.page, 'fin_event');
  const recorded = async () =>
    (await firstLines(acc.page, 50)).filter((line) => line.includes('yazıldı')).slice(0, 2);
  show('M Mühasib with money', await recorded());
  show(
    'M money off on f1',
    await inMock(acc.page, ['roles'], ([roles]) => {
      for (const farm of ['f1', 'f2']) {
        const row = roles.roleMatrixOf(farm).find((r) => r.role === 'ACCOUNTANT');
        row.toggles = row.toggles.map((t) => (t.module === 'finance' && t.key === 'SEE_MONEY' ? { ...t, on: false } : t));
      }
      return 'off';
    }),
  );
  // A new window: a fresh read, not the cached page of the same search.
  await acc.page.getByLabel('Başlanğıc tarix').fill('2020-01-02');
  await settle(acc.page, 1200);
  show('M Mühasib without money', await recorded());
  await acc.context.close();
}

async function backendRun() {
  const { page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  show('C count', await countText(p));
  show('K fields read', log.fields);
  log.audit.length = 0;
  await search(p, 'giriş');
  show('S «giriş» reads', log.audit);
  log.audit.length = 0;
  await search(p, 'login');
  show('S «login» reads', log.audit);
  show('S «login» count', await countText(p).catch(() => 'none'));
  await search(p, '');
  show('K lines', await firstLines(p, 3));
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p);
  show('X reads', log.exports);
  show('X hint', await hint(p));
  await p.getByRole('button', { name: 'Ləğv et' }).click();
  show('bad / contract', { bad: log.bad, contract: log.contract });
}

if (part === 'backend') await backendRun();
else await mockRun();
await browser.close();
