// Gate LGF + MX round 2: the round 1 fixes on the MSW mock app (5173). Each context starts from the seed; the run
// writes only to the page's own in-browser mock db.
// Parts: cat (G-1 catalogue reads), words (G-3 found = shown, extras too), csv (G-2 file = table), dates (G-6),
// money (the money mask next to the search and the file).
// Usage: timeout 280 node scripts/parity/gates/lgf-mx/r2-mock.mjs <width> <part>
import { readFileSync } from 'node:fs';
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'cat';
const show = (tag, v) => console.log(`${part}${width} ${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();

const keysOf = (url) =>
  [...new URL(url).searchParams.entries()]
    .filter(([k]) => !['from', 'to', 'page', 'limit'].includes(k))
    .map(([k, v]) => `${k}=${v}`)
    .join('&');

async function openAs(email, { selection = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  await context.addInitScript((value) => {
    performance.setResourceTimingBufferSize(10000);
    if (value) localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: value }, version: 1 }));
  }, selection);
  const page = await context.newPage();
  const log = { lists: [], fields: [], exports: [], bad: [], console: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.console.push(m.text().split('\n')[0].slice(0, 200));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/audit') {
      const j = await r.json().catch(() => null);
      log.lists.push({ url: r.url(), status: r.status(), total: j?.meta?.total, n: j?.data?.length, code: j?.error?.code });
    } else if (u.pathname === '/v1/audit/fields') log.fields.push(r.status());
    else if (u.pathname.startsWith('/v1/exports')) log.exports.push(`${r.status()} ${u.pathname} ${keysOf(r.url())}`);
    else if (r.status() >= 400) log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  await page.goto(`${APP}/login`);
  await login(page, email);
  return { context, page, log };
}
async function login(page, email) {
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await settle(page, 700);
}
async function settle(p, ms = 800) {
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(ms);
}
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await settle(p);
};
const count = (p) =>
  p.locator('span').filter({ hasText: /qeyd/ }).filter({ hasText: /\// }).first().innerText().catch(() => 'none');
const box = (p) => p.getByRole('textbox', { name: 'jurnalda axtar — kim / modul / dəyişiklik…' });
const search = async (p, text) => {
  await box(p).fill(text);
  await settle(p, 1000);
};
const wide = async (p) => {
  await p.getByLabel('Başlanğıc tarix').fill('2020-01-01');
  await settle(p, 1000);
};
/** Rows of the table: who, time, module, operation, change title. */
const tableRows = (p) =>
  p.locator('table tbody tr').evaluateAll((trs) =>
    trs.map((tr) => {
      const td = [...tr.querySelectorAll('td')];
      return {
        who: td[0]?.querySelector('[title]')?.getAttribute('title') ?? td[0]?.innerText.trim(),
        time: td[1]?.innerText.trim(),
        module: td[2]?.getAttribute('title'),
        op: td[3]?.innerText.trim(),
        change: td[4]?.getAttribute('title'),
      };
    }),
  );
const allRows = async (p) => {
  for (let i = 0; i < 30; i += 1) {
    const more = p.getByRole('button', { name: /^Daha .*göstər/ });
    if (!(await more.count())) break;
    await more.first().click();
    await settle(p, 500);
  }
  return tableRows(p);
};
const tableWords = async (p) => {
  const lines = (await tableRows(p)).map((r) => r.change ?? '');
  return {
    worded: lines.filter((x) => /Gözləyir|Təsdiqləndi|Tamamlandı|Sərmayə|Gəlir|Məsrəf/.test(x)).length,
    raw: lines.filter((x) => /: (PENDING|CONFIRMED|COMPLETED|CANCELLED|VOID|INCOME|EXPENSE|CAPEX)\b|→ (PENDING|CONFIRMED|COMPLETED|CANCELLED|VOID)\b/.test(x)).length,
  };
};
/** The page's QueryClient (the React root's provider props). */
const invalidateAll = (p) =>
  p.evaluate(() => {
    const root = document.getElementById('root');
    const key = Object.keys(root).find((k) => k.startsWith('__reactContainer$'));
    const stack = [root[key]];
    while (stack.length) {
      const f = stack.pop();
      if (!f) continue;
      if (f.memoizedProps?.client?.invalidateQueries) {
        void f.memoizedProps.client.invalidateQueries();
        return 'invalidated';
      }
      stack.push(f.child, f.sibling);
    }
    return 'no client';
  });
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
const M = {
  audit: '/src/mocks/audit\\.ts(\\?|$)',
  fx: '/src/mocks/fixtures\\.ts(\\?|$)',
  db: '/src/mocks/db\\.ts(\\?|$)',
  handlers: '/src/mocks/handlers/audit\\.ts(\\?|$)',
  labels: '/src/features/audit/labels\\.ts(\\?|$)',
  change: '/src/features/audit/change\\.ts(\\?|$)',
  fields: '/src/mocks/auditFields\\.ts(\\?|$)',
  format: '/src/shared/lib/format\\.ts(\\?|$)',
  i18n: '/deps/i18next\\.js',
  roles: '/src/mocks/roles\\.ts(\\?|$)',
};
/**
 * The rows the reader may see in the window whose SHOWN text (who, module, operation, change line, time) holds the
 * word, against the mock's answer to the URL the app sent: missing (shown, not found) and extra (found, not shown).
 */
const coverage = (p, email, word, url, money = true) =>
  inPage(
    p,
    [M.audit, M.fx, M.db, M.handlers, M.labels, M.change, M.fields, M.format, M.i18n],
    ([audit, fx, { db }, handlers, labels, change, { AUDIT_FIELDS, withoutMoney }, { formatDateTime }, i18n], [email, word, url, money]) => {
      const t = i18n.default.getFixedT('az');
      const user = fx.USERS.find((u) => u.email === email);
      const fold = (x) => x.replace(/[İIı]/g, 'i').toLowerCase();
      const params = new URL(url).searchParams;
      const from = Date.parse(params.get('from'));
      const to = Date.parse(params.get('to'));
      const rows = audit
        .auditRows()
        .filter(audit.readableBy(user))
        .filter((r) => Date.parse(r.occurredAt) >= from && Date.parse(r.occurredAt) <= to)
        .map((r) => (money ? r : { ...r, diff: withoutMoney(r.sourceModule, r.diff) }));
      const shown = (r) =>
        [
          labels.actorLabel(r, t),
          labels.moduleLabel(r.sourceModule, t),
          labels.operationBadge(r.operation, t).label,
          change.changeLine(r, t, user.farms, AUDIT_FIELDS),
          formatDateTime(r.occurredAt),
        ].join(' | ');
      const expected = new Set(rows.filter((r) => fold(shown(r)).includes(fold(word.trim()))).map((r) => r.id));
      const token = [...db.tokens.entries()].find(([, id]) => id === user.id)?.[0];
      const answer = handlers.readerJournal(new Request(url, { headers: { Authorization: `Bearer ${token}` } }));
      if ('error' in answer) return { error: answer.error.status };
      const got = new Set(answer.rows.map((r) => r.id));
      const byId = new Map(rows.map((r) => [r.id, r]));
      const missing = [...expected].filter((id) => !got.has(id));
      const extra = [...got].filter((id) => !expected.has(id));
      return {
        inWindow: rows.length,
        shown: expected.size,
        found: got.size,
        missing: missing.length,
        extra: extra.length,
        missingSample: missing.slice(0, 2).map((id) => shown(byId.get(id))),
        extraSample: extra.slice(0, 3).map((id) => {
          const r = byId.get(id);
          return r ? `${shown(r)} || raw ${r.actorRole} ${r.docNo ?? ''} ${r.reason ?? ''} ${JSON.stringify(r.diff).slice(0, 160)}` : id;
        }),
      };
    },
    [email, word, url, money],
  );

async function cat() {
  const { context, page: p, log } = await openAs('sahib@shoomla.az', { selection: 'f1' });
  await go(p, '/audit');
  show('fields after load', log.fields);
  await wide(p);
  show('words after load', await tableWords(p));
  await search(p, 'Gözləyir');
  await search(p, '');
  show('fields after searches', log.fields);
  await p.locator('table tbody tr button').first().click();
  await settle(p, 500);
  show('detail text', (await p.getByRole('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 160));
  await p.getByRole('dialog').getByRole('button').first().click();
  await settle(p, 500);
  show('fields after detail open / close', log.fields);
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p);
  await p.getByRole('button', { name: 'Ləğv et' }).click();
  await settle(p, 1200);
  show('fields after drawer «Ləğv et»', log.fields);
  show('words after drawer cancel', await tableWords(p));
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p);
  const [download] = await Promise.all([
    p.waitForEvent('download', { timeout: 10000 }),
    p.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).click(),
  ]);
  await download.path();
  await settle(p, 1500);
  show('fields after «İxrac et» file', log.fields);
  show('dialog after file', await p.getByRole('dialog').count());
  if (await p.getByRole('dialog').count()) {
    await p.getByRole('button', { name: 'Ləğv et' }).click();
    await settle(p, 1000);
  }
  show('fields after file + close', log.fields);
  // A write elsewhere (task norm PUT, every mutation success invalidates the audit root), then back.
  await go(p, '/registry/tasks');
  const input = p.getByRole('textbox', { name: 'Norma — adambaşı/gün: Kölgələmə toru' });
  await input.fill('450');
  await input.blur();
  await settle(p, 1200);
  show('norm toast', (await p.getByText(/^Yadda saxlanıldı/).allInnerTexts()).length);
  await go(p, '/audit');
  show('fields after write + back', log.fields);
  show('words after write + back', await tableWords(p));
  // A write while the journal is open: a norm PUT from the page itself (mutation cache onSuccess).
  await go(p, '/');
  await go(p, '/audit');
  show('fields after leave + return', log.fields);
  // The app's global invalidate (farms.ts:30, farmSettings.ts:254, 271, 354, 413): away from /audit, then back.
  await go(p, '/');
  show('global invalidate away', await invalidateAll(p));
  await settle(p, 800);
  show('fields right after global invalidate away', log.fields);
  await go(p, '/audit');
  show('fields after global invalidate away + back', log.fields);
  show('global invalidate on /audit', await invalidateAll(p));
  await settle(p, 1200);
  show('fields after global invalidate on /audit', log.fields);
  show('words after global invalidate', await tableWords(p));
  // Logout and a new login: a new session reads once again.
  if (width < 768) await p.getByRole('button', { name: 'Menyunu aç' }).click().catch(() => undefined);
  await p.getByRole('button', { name: 'Çıxış' }).filter({ visible: true }).first().click();
  await p.getByLabel('E-poçt').waitFor();
  await settle(p, 500);
  const before = log.fields.length;
  await login(p, 'sahib@shoomla.az');
  await go(p, '/audit');
  show('fields of the new session', log.fields.slice(before));
  await wide(p);
  show('words in the new session', await tableWords(p));
  show('doc width', await p.evaluate(() => document.documentElement.scrollWidth));
  show('bad / console', { bad: log.bad, console: log.console.slice(0, 5) });
  await context.close();
}

async function words() {
  const { context, page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  await wide(p);
  // The 50-value cap: the most codes one typed text of 3+ letters can add (every 3..6-letter piece of every word).
  show(
    'cap: most codes per key',
    await inPage(p, ['/src/features/audit/search\\.ts(\\?|$)', M.i18n], ([search, i18n]) => {
      const words = [];
      for (const lng of ['az', 'en']) {
        const walk = (o) => (typeof o === 'string' ? words.push(o) : Object.values(o ?? {}).forEach(walk));
        walk(i18n.default.getResourceBundle(lng, 'translation')?.audit);
      }
      const pieces = new Set();
      for (const w of words) for (let n = 3; n <= 6; n += 1) for (let i = 0; i + n <= w.length; i += 1) pieces.add(w.slice(i, i + n));
      const max = { qModule: [0, ''], qOperation: [0, ''], qField: [0, ''], qValue: [0, ''] };
      for (const piece of pieces) {
        if (!/[\p{L}\p{N}]{3}/u.test(piece)) continue;
        const keys = search.searchKeys(piece);
        for (const k of Object.keys(max)) if (keys[k].length > max[k][0]) max[k] = [keys[k].length, piece];
      }
      return { pieces: pieces.size, max };
    }),
  );
  const list = ['Gözləyir', 'Məbləğ', 'Sərmayə', 'təsdiqləndi', 'ləğv edildi', 'Status', 'giriş', 'Pending', 'Tarix'];
  for (const word of list) {
    log.lists.length = 0;
    await search(p, word);
    const last = log.lists.at(-1);
    show(`«${word}» sent`, last ? `${last.status} ${keysOf(last.url)} total=${last.total}` : 'no read');
    if (last) show(`«${word}» coverage`, await coverage(p, 'sahib@shoomla.az', word, last.url));
    show(`«${word}» count chip`, await count(p));
  }
  // The export preview / file of a search: same keys, hint count = list count.
  for (const word of ['Gözləyir', 'Tarix']) {
    await search(p, word);
    const listKeys = keysOf(log.lists.at(-1).url);
    log.exports.length = 0;
    await p.getByRole('button', { name: 'İxrac' }).click();
    await settle(p);
    await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
    await settle(p);
    show(`X «${word}» preview`, log.exports);
    show(`X «${word}» same keys as list`, log.exports.some((x) => x.includes('/v1/exports/preview') && x.endsWith(listKeys.split('&').filter((k) => !k.startsWith('type=')).join('&'))) || listKeys);
    show(`X «${word}» hint`, (await p.getByRole('dialog').locator('p').filter({ hasText: /sətir/ }).first().innerText()).replace(/\s+/g, ' '));
    show(`X «${word}» list count`, await count(p));
    const [download] = await Promise.all([
      p.waitForEvent('download', { timeout: 10000 }),
      p.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).click(),
    ]);
    const text = readFileSync(await download.path(), 'utf8');
    show(`X «${word}» file rows`, text.split('\r\n').length - 1);
    show(`X «${word}» file request`, log.exports.filter((x) => x.includes('/v1/exports ')));
    await settle(p, 800);
    if (await p.getByRole('dialog').count()) await p.getByRole('button', { name: 'Ləğv et' }).click();
    await settle(p, 800);
  }
  // «Daha … göstər» with a search: the next page carries the same keys.
  await search(p, 'yaradıldı');
  const firstKeys = keysOf(log.lists.at(-1).url);
  const rowsBefore = await p.locator('table tbody tr').count();
  log.lists.length = 0;
  const more = p.getByRole('button', { name: /^Daha .*göstər/ });
  show('more button', (await more.allInnerTexts()).map((x) => x.trim()));
  if (await more.count()) {
    await more.first().click();
    await settle(p, 800);
    const next = log.lists.at(-1);
    show('more read', next ? `${new URL(next.url).searchParams.get('page')} same keys=${keysOf(next.url) === firstKeys}` : 'no read');
    show('more rows', `${rowsBefore} → ${await p.locator('table tbody tr').count()}`);
  }
  // The 3-character hint: no read.
  log.lists.length = 0;
  await search(p, 'Gö');
  show('«Gö» reads', log.lists.map((x) => `${x.status} keys=${keysOf(x.url) || '(none)'}`));
  show('«Gö» hint', (await p.getByText(/ən az 3/).allInnerTexts()).map((x) => x.trim()));
  // The mock 422 for qField / qValue without q, and above 50 values.
  show(
    '422 rules',
    await inPage(p, [M.db, M.fx, M.handlers], async ([{ db }, fx, handlers]) => {
      const user = fx.USERS.find((u) => u.email === 'sahib@shoomla.az');
      const token = [...db.tokens.entries()].find(([, id]) => id === user.id)?.[0];
      const ask = async (qs) => {
        const a = handlers.readerJournal(
          new Request(`${location.origin}/v1/audit?from=2020-01-01T00:00:00%2B04:00&${qs}`, { headers: { Authorization: `Bearer ${token}` } }),
        );
        if (!('error' in a)) return `rows ${a.rows.length}`;
        const j = await a.error.json();
        return `${a.error.status} ${j?.error?.code ?? ''} ${JSON.stringify(j?.error?.details ?? '').slice(0, 120)}`;
      };
      return {
        qFieldNoQ: await ask('qField=amount'),
        qValueNoQ: await ask('qValue=PENDING'),
        qValue51: await ask(`q=abc&${Array.from({ length: 51 }, (_, i) => `qValue=V${i}`).join('&')}`),
        qFieldLong: await ask(`q=abc&qField=${'x'.repeat(101)}`),
        withQ: await ask('q=Gözləyir&qValue=PENDING'),
      };
    }),
  );
  // The en words: in this az session the en chunk is not loaded (lazy, i18n.ts:10-21); then after a switch to en.
  show('en bundle loaded in the az session', await inPage(p, [M.i18n], ([i18n]) => i18n.default.hasResourceBundle('en', 'translation')));
  for (const word of ['Pending', 'Voided', 'Amount']) {
    log.lists.length = 0;
    await search(p, word);
    const last = log.lists.at(-1);
    show(`az session «${word}» sent`, last ? `${keysOf(last.url)} total=${last.total}` : 'no read');
  }
  await inPage(p, ['/src/shared/i18n/i18n\\.ts(\\?|$)'], async ([i18n]) => i18n.changeLanguage('en'));
  await settle(p, 800);
  for (const word of ['Pending', 'Voided', 'Amount', 'Gözləyir']) {
    log.lists.length = 0;
    await p.getByRole('textbox').first().fill(word);
    await settle(p, 1000);
    const last = log.lists.at(-1);
    show(`en session «${word}» sent`, last ? `${keysOf(last.url)} total=${last.total}` : 'no read');
  }
  await inPage(p, ['/src/shared/i18n/i18n\\.ts(\\?|$)'], async ([i18n]) => i18n.changeLanguage('az'));
  show('bad / console', { bad: log.bad, console: log.console.slice(0, 5) });
  await context.close();
}

async function csv() {
  for (const [email, q] of [
    ['sahib@shoomla.az', ''],
    ['sahib@shoomla.az', 'Gözləyir'],
    ['menecer@shoomla.az', ''],
    ['muhasib@shoomla.az', ''],
  ]) {
    const { context, page: p, log } = await openAs(email);
    await go(p, '/audit');
    await wide(p);
    if (q) await search(p, q);
    const table = await allRows(p);
    await p.getByRole('button', { name: 'İxrac' }).click();
    await settle(p);
    const options = await p.getByRole('dialog').getByRole('combobox').locator('option').evaluateAll((os) => os.map((o) => o.value));
    if (!options.includes('audit')) {
      show(`${email} «${q}» audit type offered`, options);
      await context.close();
      continue;
    }
    await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
    await settle(p);
    const [download] = await Promise.all([
      p.waitForEvent('download', { timeout: 10000 }),
      p.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).click(),
    ]);
    const text = readFileSync(await download.path(), 'utf8').replace(/^﻿/, '');
    const lines = text.split('\r\n').slice(1).map((l) => l.slice(1, -1).split('";"').map((c) => c.replace(/""/g, '"').replace(/^'/, '')));
    const diffs = [];
    for (let i = 0; i < Math.max(lines.length, table.length); i += 1) {
      const f = lines[i];
      const r = table[i];
      if (!f || !r) {
        diffs.push({ i, file: f?.join(' | '), table: r && Object.values(r).join(' | ') });
        continue;
      }
      if (f[3] !== r.change || f[1] !== r.module || f[2] !== r.op || f[4] !== r.time || f[0] !== r.who)
        diffs.push({ i, file: f.join(' | '), table: [r.who, r.module, r.op, r.change, r.time].join(' | ') });
    }
    show(`${email} «${q}» rows file / table`, `${lines.length} / ${table.length} / list ${log.lists.at(-1)?.total}`);
    show(`${email} «${q}» differing rows`, diffs.length);
    show(`${email} «${q}» diff sample`, diffs.slice(0, 4));
    show(
      `${email} «${q}» raw codes in file`,
      text.match(/(Status|Növ): [^"]*?\b(PENDING|CONFIRMED|CANCELLED|VOID|COMPLETED|PARTIAL|INCOME|EXPENSE|CAPEX)\b/g)?.slice(0, 4) ?? [],
    );
    show(`${email} «${q}» money cells`, { file: (text.match(/Məbləğ: [^"·]*₼/g) ?? []).length, table: table.filter((r) => /Məbləğ: .*₼/.test(r.change ?? '')).length });
    show(`${email} «${q}» file request`, log.exports.filter((x) => x.includes('/v1/exports ')));
    await context.close();
  }
}

async function dates() {
  const { context, page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  await wide(p);
  const list = [
    '3.12.2026', '03.12.2026', '12.2026', '3.12.2026 9:05', '03.12.2026 09:05', '03.12.2026 14:05', '4.12.2026', '04.12.2026',
    '24.9.2026 12:00', '24.09.2026 12:00', '2026', '12.2026x', '123.12.2026', '31.02.2026', '3.13.2026', '3.12.2026 24:00', '3.12',
  ];
  const found = {};
  for (const text of list) {
    log.lists.length = 0;
    await search(p, text);
    const last = log.lists.at(-1);
    if (!last) {
      show(`«${text}»`, `no read; hint ${(await p.getByText(/ən az 3/).count()) > 0}`);
      continue;
    }
    const s = new URL(last.url).searchParams;
    const ids = await inPage(p, [M.handlers, M.db, M.fx], ([handlers, { db }, fx], url) => {
      const user = fx.USERS.find((u) => u.email === 'sahib@shoomla.az');
      const token = [...db.tokens.entries()].find(([, id]) => id === user.id)?.[0];
      const a = handlers.readerJournal(new Request(url, { headers: { Authorization: `Bearer ${token}` } }));
      return 'error' in a ? [`error ${a.error.status}`] : a.rows.map((r) => r.id).sort();
    }, last.url);
    found[text] = ids.join(',');
    show(`«${text}»`, `${last.status} qFrom=${s.get('qFrom') ?? '-'} qTo=${s.get('qTo') ?? '-'} total=${last.total} chip=${await count(p)}`);
  }
  for (const [a, b] of [['3.12.2026', '03.12.2026'], ['3.12.2026 9:05', '03.12.2026 09:05'], ['4.12.2026', '04.12.2026'], ['24.9.2026 12:00', '24.09.2026 12:00']])
    show(`same rows «${a}» = «${b}»`, found[a] !== undefined && found[a] === found[b]);
  show('bad / console', { bad: log.bad, console: log.console.slice(0, 5) });
  await context.close();
}

async function money() {
  // The Mühasib with money read off on f2 only (header f1), then on f1 and f2.
  for (const off of [['f2'], ['f1', 'f2']]) {
    const { context, page: p, log } = await openAs('muhasib@shoomla.az', { selection: 'f1' });
    await go(p, '/audit');
    await inPage(p, [M.roles], ([roles], farms) => {
      for (const farm of farms) {
        const row = roles.roleMatrixOf(farm).find((r) => r.role === 'ACCOUNTANT');
        row.toggles = row.toggles.map((t) => (t.module === 'finance' && t.key === 'SEE_MONEY' ? { ...t, on: false } : t));
      }
    }, off);
    await wide(p);
    const tag = `off ${off.join('+')}`;
    for (const word of ['Məbləğ', '1800', '3500', '18124']) {
      log.lists.length = 0;
      await search(p, word);
      const last = log.lists.at(-1);
      show(`${tag} «${word}» sent`, last ? `${last.status} ${keysOf(last.url)} total=${last.total}` : 'no read');
      const lines = (await tableRows(p)).map((r) => `${r.module} | ${r.change}`);
      show(`${tag} «${word}» table`, lines.slice(0, 4));
    }
    await search(p, '');
    const finance = (await allRows(p)).filter((r) => /Maliyyə/.test(r.module ?? ''));
    show(`${tag} table finance rows with ₼`, `${finance.filter((r) => /₼/.test(r.change ?? '')).length} of ${finance.length}`);
    await p.getByRole('button', { name: 'İxrac' }).click();
    await settle(p);
    const options = await p.getByRole('dialog').getByRole('combobox').locator('option').evaluateAll((os) => os.map((o) => o.value));
    show(`${tag} drawer types`, options);
    if (options.includes('audit')) {
      await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
      await settle(p);
      const [download] = await Promise.all([
        p.waitForEvent('download', { timeout: 10000 }),
        p.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).click(),
      ]);
      const text = readFileSync(await download.path(), 'utf8');
      const rows = text.split('\r\n').filter((l) => l.includes('"Maliyyə"'));
      show(`${tag} file finance rows with ₼`, `${rows.filter((l) => l.includes('₼')).length} of ${rows.length}`);
      show(`${tag} file sample`, rows.filter((l) => l.includes('₼')).slice(0, 2));
    }
    show(
      `${tag} direct file request`,
      await inPage(p, [M.db, M.fx], async ([{ db }, fx]) => {
        const user = fx.USERS.find((u) => u.email === 'muhasib@shoomla.az');
        const token = [...db.tokens.entries()].find(([, id]) => id === user.id)?.[0];
        const r = await fetch('http://localhost:3000/v1/exports?type=audit&from=2020-01-01T00:00:00%2B04:00&to=2026-12-31T23:59:59.999%2B04:00', { headers: { Authorization: `Bearer ${token}` } });
        const j = await r.json();
        return `${r.status} ${j?.error?.code ?? ''} ${(j?.data?.content?.match(/Məbləğ: [^"·]*₼/g) ?? []).length} amounts`;
      }),
    );
    await context.close();
  }
}

try {
  await { cat, words, csv, dates, money }[part]();
} catch (error) {
  show('ERROR', String(error).split('\n').slice(0, 3).join(' / ').slice(0, 400));
} finally {
  await browser.close();
}
