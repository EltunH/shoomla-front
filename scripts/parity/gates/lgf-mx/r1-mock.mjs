// Gate LGF + MX round 1: LGF on the MSW mock app (5173). Each context starts from the seed; the run writes only to the
// page's own in-browser mock db (no server data).
// Tags: S search words (every row that SHOWS the word is found), D dates, C count, K catalogue reads, X export,
// F future rows, M money mask (Viewer readers).
// Usage: timeout 280 node scripts/parity/gates/lgf-mx/r1-mock.mjs [width] [part]   part: words | rest
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'words';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
  const page = await context.newPage();
  const log = { audit: [], urls: [], fields: [], exports: [], bad: [], console: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.console.push(m.text().split('\n')[0].slice(0, 200));
  });
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/v1/audit') log.urls.push(r.url());
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const s = u.searchParams;
    if (u.pathname === '/v1/audit') {
      const j = await r.json().catch(() => null);
      log.audit.push(
        `${r.status()} q=${s.get('q') ?? '-'} qModule=${s.getAll('qModule').join(',') || '-'} qOperation=${s.getAll('qOperation').join(',') || '-'} qFrom=${s.get('qFrom') ?? '-'} qTo=${s.get('qTo') ?? '-'} total=${j?.meta?.total ?? '-'} totalAll=${j?.meta?.totalAll ?? '-'} ${j?.error?.code ?? ''}`,
      );
    } else if (u.pathname === '/v1/audit/fields') log.fields.push(r.status());
    else if (u.pathname.startsWith('/v1/exports'))
      log.exports.push(`${r.status()} ${u.pathname} ${[...s.entries()].map(([k, v]) => `${k}=${v}`).join('&')}`);
    else if (r.status() >= 400) log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(700);
  return { context, page, log };
}
const settle = async (p, ms = 800) => {
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(ms);
};
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await settle(p);
};
const count = (p) =>
  p.locator('span').filter({ hasText: /qeyd/ }).filter({ hasText: /\// }).first().innerText().catch(() => 'none');
const search = async (p, text) => {
  await p.getByRole('textbox', { name: 'jurnalda axtar — kim / modul / dəyişiklik…' }).fill(text);
  await settle(p, 1000);
};
const wide = async (p) => {
  await p.getByLabel('Başlanğıc tarix').fill('2020-01-01');
  await settle(p, 1000);
};

/**
 * In the page: the rows the reader may see in the window whose SHOWN text (module word, operation word, change line or
 * time) holds the typed word, and whether the mock answers each of them for the URL the app really sent.
 */
const coverage = (p, email, word, url) =>
  p.evaluate(
    async ([email, word, url]) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const load = async (re) => {
        const found = names.find((n) => re.test(n));
        if (!found) throw new Error(`no module ${re}`);
        return import(new URL(found).pathname + new URL(found).search);
      };
      const audit = await load(/\/src\/mocks\/audit\.ts(\?|$)/);
      const fx = await load(/\/src\/mocks\/fixtures\.ts(\?|$)/);
      const { db } = await load(/\/src\/mocks\/db\.ts(\?|$)/);
      const handlers = await load(/\/src\/mocks\/handlers\/audit\.ts(\?|$)/);
      const labels = await load(/\/src\/features\/audit\/labels\.ts(\?|$)/);
      const change = await load(/\/src\/features\/audit\/change\.ts(\?|$)/);
      const { AUDIT_FIELDS } = await load(/\/src\/mocks\/auditFields\.ts(\?|$)/);
      const { formatDateTime } = await load(/\/src\/shared\/lib\/format\.ts(\?|$)/);
      const i18n = (await load(/\/deps\/i18next\.js/)).default;
      const t = i18n.getFixedT('az');
      const user = fx.USERS.find((u) => u.email === email);
      const fold = (x) => x.replace(/[İIı]/g, 'i').toLowerCase();
      const params = new URL(url).searchParams;
      const from = Date.parse(params.get('from'));
      const to = Date.parse(params.get('to'));
      const rows = audit
        .auditRows()
        .filter(audit.readableBy(user))
        .filter((r) => Date.parse(r.occurredAt) >= from && Date.parse(r.occurredAt) <= to);
      const shown = (r) =>
        [
          labels.moduleLabel(r.sourceModule, t),
          labels.operationBadge(r.operation, t).label,
          change.changeLine(r, t, user.farms, AUDIT_FIELDS),
          formatDateTime(r.occurredAt),
        ].join(' | ');
      const expected = rows.filter((r) => fold(shown(r)).includes(fold(word.trim())));
      const token = [...db.tokens.entries()].find(([, id]) => id === user.id)?.[0];
      const request = new Request(url, { headers: { Authorization: `Bearer ${token}` } });
      const answer = handlers.readerJournal(request);
      if ('error' in answer) return { error: answer.error.status };
      const got = new Set(answer.rows.map((r) => r.id));
      const missing = expected.filter((r) => !got.has(r.id));
      return {
        inWindow: rows.length,
        shownHolds: expected.length,
        answered: answer.rows.length,
        missing: missing.length,
        sample: missing.slice(0, 2).map(shown),
      };
    },
    [email, word, url],
  );

async function words() {
  const { context, page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  show('K fields after load', log.fields);
  show('C count default', await count(p));
  await wide(p);
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const today = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
  const month = `${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
  const list = [
    'giriş', 'GİRİŞ', 'Sahə işləri', 'Reyestr', 'Maliyyə', 'Hesabat', 'Bağlar', 'Tənzimləmələr',
    'yaradıldı', 'ləğv edildi', 'təsdiqləndi', 'yazıldı', 'rədd', 'ixrac',
    'Gözləyir', 'Məbləğ', 'Sərmayə', 'Ləğv edildi',
    today, month, '24.09.2026 12:00', '31.02.2026',
  ];
  for (const word of list) {
    log.urls.length = 0;
    log.audit.length = 0;
    await search(p, word);
    const url = log.urls.at(-1);
    show(`S «${word}» sent`, log.audit.at(-1) ?? 'no read');
    if (url) show(`S «${word}» coverage`, await coverage(p, 'sahib@shoomla.az', word, url));
  }
  await search(p, '');
  show('K fields after searches', log.fields);
  show('S bad / console', { bad: log.bad, console: log.console.slice(0, 5) });
  await context.close();
}

async function rest() {
  const { context, page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  // F: no journal row after now (the attendance seed, R2-1), checked on every derived row.
  show(
    'F rows after now',
    await p.evaluate(async () => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const found = names.find((n) => /\/src\/mocks\/audit\.ts(\?|$)/.test(n));
      const audit = await import(new URL(found).pathname + new URL(found).search);
      const rows = audit.auditRows();
      const late = rows.filter((r) => Date.parse(r.occurredAt) > Date.now());
      const newest = rows.map((r) => r.occurredAt).sort().at(-1);
      return { rows: rows.length, late: late.map((r) => `${r.operation} ${r.occurredAt}`), newest, now: new Date().toISOString() };
    }),
  );
  show('F first rows', (await p.locator('table tbody tr').allInnerTexts()).slice(0, 2).map((x) => x.replace(/\s+/g, ' ')));
  // K: catalogue reads around a detail and the export drawer.
  show('K fields after load', log.fields);
  show('K view label', await p.locator('table tbody tr button').first().getAttribute('aria-label'));
  await p.locator('table tbody tr button').first().click();
  await settle(p, 500);
  show('K detail text', (await p.getByRole('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 240));
  await p.keyboard.press('Escape');
  await settle(p, 500);
  show('K dialogs after Escape (Q679 a keeps it)', await p.getByRole('dialog').count());
  await p.getByRole('dialog').getByRole('button').first().click();
  await settle(p, 500);
  show('K dialogs after ×', await p.getByRole('dialog').count());
  show('K fields after detail', log.fields);
  show('K search box count', await p.getByRole('textbox').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? e.getAttribute('placeholder'))));
  await search(p, 'rədd');
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p);
  show('X export reads («rədd»)', log.exports);
  show('X hint', (await p.getByRole('dialog').locator('p').filter({ hasText: /sətir/ }).first().innerText()).replace(/\s+/g, ' '));
  if (width < 768) show('X doc width', await p.evaluate(() => document.documentElement.scrollWidth));
  await p.getByRole('button', { name: 'Ləğv et' }).click();
  await settle(p, 1000);
  show('K fields after drawer cancel', log.fields);
  show('C count', await count(p));
  show('bad / console', { bad: log.bad, console: log.console.slice(0, 5) });
  await context.close();

  // M: the Viewer readers; finance rows written («yazıldı») with or without «Məbləğ».
  for (const email of ['baxis@shoomla.az', 'sezonbaxis@shoomla.az']) {
    const v = await openAs(email);
    await go(v.page, '/audit');
    await wide(v.page);
    await search(v.page, 'yazıldı');
    const lines = (await v.page.locator('table tbody tr').allInnerTexts()).map((x) => x.replace(/\s+/g, ' '));
    show(`M ${email} count`, await count(v.page));
    show(`M ${email} finance lines`, lines.filter((x) => x.includes('Maliyyə')).slice(0, 3));
    show(
      `M ${email} money toggle`,
      await v.page.evaluate(async (mail) => {
        const names = performance.getEntriesByType('resource').map((e) => e.name);
        const load = async (re) => {
          const found = names.find((n) => re.test(n));
          return found ? import(new URL(found).pathname + new URL(found).search) : null;
        };
        const fx = await load(/\/src\/mocks\/fixtures\.ts(\?|$)/);
        const user = fx.USERS.find((u) => u.email === mail);
        return { role: user.role, farms: user.farms.map((f) => f.id) };
      }, email),
    );
    await go(v.page, '/finance');
    show(`M ${email} finance page has ₼`, (await v.page.locator('main').innerText().catch(() => '')).includes('₼'));
    await v.context.close();
  }
}

/** Imports page modules by path regex and runs `fn(mods, arg)` in the page. */
const inPage = (p, res, fn, arg) =>
  p.evaluate(
    async ([res, source, arg]) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const mods = [];
      for (const re of res) {
        const found = names.find((n) => new RegExp(re).test(n));
        if (!found) return { error: `no module ${re}` };
        mods.push(await import(new URL(found).pathname + new URL(found).search));
      }
      return new Function('mods', 'arg', `return (${source})(mods, arg)`)(mods, arg);
    },
    [res, fn.toString(), arg],
  );

async function capAndMoney() {
  // C / X: the cap state (10 001 sign-in rows in the page's mock db), at this width.
  const { context, page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  show(
    'C seed',
    await inPage(p, ['/src/mocks/audit\\.ts(\\?|$)', '/src/mocks/fixtures\\.ts(\\?|$)'], ([audit, fx]) => {
      const user = fx.USERS.find((u) => u.email === 'sahib@shoomla.az');
      for (let i = 0; i < 10001; i += 1) audit.logAudit(user, { sourceModule: 'auth', operation: 'login', diff: [] });
      return 10001;
    }),
  );
  await search(p, 'logi');
  await search(p, '');
  await settle(p, 1500);
  show('C capped count', await count(p));
  show('C last read', log.audit.at(-1));
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p, 1500);
  show('X capped hint', (await p.getByRole('dialog').locator('p').filter({ hasText: /sətir/ }).first().innerText()).replace(/\s+/g, ' '));
  const button = p.getByRole('dialog').getByRole('button', { name: 'İxrac et' });
  log.exports.length = 0;
  await button.dblclick();
  await settle(p, 1500);
  show('X file requests after a double click', log.exports.filter((x) => x.includes('/v1/exports ')).length || log.exports);
  show('X cap toast', (await p.getByText(/sətirdən çox/).allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')));
  show('X button enabled again', await button.isEnabled());
  show('X drawer open', await p.getByRole('dialog').count());
  show('X doc width', await p.evaluate(() => document.documentElement.scrollWidth));
  await context.close();

  // M: the Mühasib with money read off on f1 and f2 (no seed reader lacks it): the finance rows and the finance page.
  const a = await openAs('muhasib@shoomla.az');
  await go(a.page, '/audit');
  await inPage(a.page, ['/src/mocks/roles\\.ts(\\?|$)'], ([roles]) => {
    for (const farm of ['f1', 'f2']) {
      const row = roles.roleMatrixOf(farm).find((r) => r.role === 'ACCOUNTANT');
      row.toggles = row.toggles.map((t) => (t.module === 'finance' && t.key === 'SEE_MONEY' ? { ...t, on: false } : t));
    }
    return 'off';
  });
  await wide(a.page);
  await search(a.page, 'yazıldı');
  const lines = (await a.page.locator('table tbody tr').allInnerTexts()).map((x) => x.replace(/\s+/g, ' '));
  show('M Mühasib money off: finance lines', lines.filter((x) => x.includes('Maliyyə')).slice(0, 2));
  show('M Mühasib money off: any ₼ in the table', lines.some((x) => x.includes('₼')));
  await a.context.close();
}

async function csv() {
  // The audit file of three finance rows next to the table lines of the same rows.
  const { context, page: p } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  await wide(p);
  await search(p, 'ləğv edildi');
  show('V table', (await p.locator('table tbody tr').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')));
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p);
  const [download] = await Promise.all([
    p.waitForEvent('download', { timeout: 10000 }),
    p.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).click(),
  ]);
  const path = await download.path();
  const { readFileSync } = await import('node:fs');
  show('V file', readFileSync(path, 'utf8').split('\r\n'));
  await context.close();
}

try {
  if (part === 'csv') await csv();
  else if (part === 'rest') await rest();
  else if (part === 'cap') await capAndMoney();
  else await words();
} finally {
  await browser.close();
}
