// Gate LGF + MX round 1 fixes, the builder's own live run (docs/inventory/gates/lgf-mx-group.md G-1 .. G-4, G-6).
// mock: the MSW app 5173 (each context starts from the seed; writes only to the page's own in-browser mock db).
// backend: the real backend app 5180 (API 5000): one Sahib login, in-app navigation only, no sortable head click, no
// write (the export drawer is opened and cancelled), 1280 then 390 in the same session.
// Tags: K catalogue reads (G-1), S search words found = shown (G-3), D dates (G-6), F file cell = table line (G-2),
// N task norm toast after an unmount (G-4), W document width.
// Usage: timeout 280 node scripts/parity/gates/lgf-mx/fix-r1.mjs mock [width] | backend
import { readFile } from 'node:fs/promises';
import { launch } from '../bg5/lock.mjs';

const part = process.argv[2] ?? 'mock';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const BOX = 'jurnalda axtar — kim / modul / dəyişiklik…';
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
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
const search = async (p, text) => {
  await p.getByRole('textbox', { name: BOX }).fill(text);
  await settle(p, 1100);
};
const count = (p) =>
  p.locator('span').filter({ hasText: /qeyd/ }).filter({ hasText: /\// }).first().innerText().catch(() => 'none');
const docWidth = (p) => p.evaluate(() => document.documentElement.scrollWidth);
const keysOf = (url) => {
  const s = new URL(url).searchParams;
  const list = (k) => s.getAll(k).join(',') || '-';
  return `keys=${[...new Set(s.keys())].join(',')} qModule=${list('qModule')} qOperation=${list('qOperation')} qField=${list('qField')} qValue=${list('qValue')} qFrom=${s.get('qFrom') ?? '-'} qTo=${s.get('qTo') ?? '-'}`;
};

const browser = await launch();

async function login(p, app, email) {
  await p.goto(`${app}/login`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await settle(p, 700);
}

function record(p) {
  const log = { lists: [], fields: [], puts: [], bad: [], console: [] };
  p.on('console', (m) => {
    if (m.type() === 'error') log.console.push(m.text().split('\n')[0].slice(0, 200));
  });
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/v1/audit') log.lists.push(r.url());
    if (r.method() === 'PUT' && /\/v1\/task-types\/[^/]+\/norm$/.test(u.pathname)) log.puts.push(u.pathname);
  });
  p.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/v1/audit/fields') log.fields.push(r.status());
    else if (u.pathname.startsWith('/v1/') && r.status() >= 400)
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  return log;
}

/** In the page: rows of the window whose shown text holds the word, and the mock's answer to the URL the app sent. */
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
      const missing = rows.filter((r) => expected.has(r.id) && !got.has(r.id));
      const extra = answer.rows.filter((r) => !expected.has(r.id));
      return {
        inWindow: rows.length,
        shown: expected.size,
        found: answer.rows.length,
        missing: missing.length,
        extra: extra.length,
        sample: [...missing, ...extra].slice(0, 2).map(shown),
      };
    },
    [email, word, url],
  );

async function mock() {
  const APP = 'http://localhost:5173';
  const tag = (x) => `${x} ${width}`;
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  await context.addInitScript(() => {
    performance.setResourceTimingBufferSize(10000);
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'f1' }, version: 1 }));
  });
  const p = await context.newPage();
  const log = record(p);
  await p.goto(`${APP}/login`);
  await p.getByLabel('E-poçt').waitFor();
  // G-4: the norm PUT answers 1.5 s later while `__slowNorm` is on, so the input can unmount first.
  await p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const moduleUrl = (part) => {
      const found = names.find((name) => name.includes(part));
      return found ? new URL(found).pathname + new URL(found).search : part;
    };
    const src = await (await fetch('/src/mocks/respond.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, delay } = await import(mswUrl);
    const { worker } = await import(moduleUrl('/src/mocks/browser.ts'));
    window.__slowNorm = false;
    worker.use(
      http.put(/\/v1\/task-types\/[^/]+\/norm$/, async () => {
        if (window.__slowNorm) await delay(1500);
      }),
    );
  });
  await login(p, APP, 'sahib@shoomla.az');
  await go(p, '/audit');
  show(tag('K fields after load'), log.fields);
  await p.getByLabel('Başlanğıc tarix').fill('2020-01-01');
  await settle(p, 1000);

  // G-3 and the earlier words: found = shown.
  for (const word of ['Gözləyir', 'Məbləğ', 'Sərmayə', 'təsdiqləndi', 'ləğv edildi', 'giriş', 'Status']) {
    log.lists.length = 0;
    await search(p, word);
    const url = log.lists.at(-1);
    show(tag(`S «${word}» sent`), url ? keysOf(url) : 'no read');
    if (url) show(tag(`S «${word}» coverage`), await coverage(p, 'sahib@shoomla.az', word, url));
    show(tag(`S «${word}» count`), await count(p));
  }
  // G-6: one-digit day = the padded day; the month; a minute; «2026» and «3.12» no range.
  const d = now.getDate();
  const m = now.getMonth() + 1;
  const y = now.getFullYear();
  for (const text of [`${d}.${m}.${y}`, `${pad(d)}.${pad(m)}.${y}`, `${pad(m)}.${y}`, '24.09.2026 12:00', '2026', '3.12']) {
    log.lists.length = 0;
    await search(p, text);
    const url = log.lists.at(-1);
    show(tag(`D «${text}» sent`), url ? keysOf(url) : 'no read');
    show(tag(`D «${text}» count`), await count(p));
  }

  // G-2: the table line of the first «Gözləyir» row = the file's «Dəyişiklik» cell of its first row.
  await search(p, 'Gözləyir');
  const firstRow = p.getByRole('table').getByRole('row').nth(1);
  const tableLine = await firstRow.getByRole('cell').nth(4).getAttribute('title').catch(() => null);
  show(tag('F table line'), tableLine ?? 'none');
  show(tag('K fields before drawer'), log.fields);
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p);
  await p.getByRole('button', { name: 'Ləğv et' }).click();
  await settle(p, 1200);
  show(tag('K fields after drawer cancel'), log.fields);
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle(p);
  const [download] = await Promise.all([
    p.waitForEvent('download', { timeout: 10000 }),
    p.getByRole('dialog').getByRole('button', { name: 'İxrac et' }).click(),
  ]);
  const text = (await readFile(await download.path(), 'utf8')).replace(/^﻿/, '');
  await settle(p, 1200);
  show(tag('K fields after file'), log.fields);
  const lines = text.split('\r\n');
  const cell = (line) => line.split('";"')[3] ?? '';
  show(tag('F file rows'), lines.length - 1);
  show(tag('F file first change'), cell(lines[1] ?? ''));
  show(tag('F file = table'), cell(lines[1] ?? '') === tableLine);
  show(tag('F file raw codes'), (text.match(/(Status|Növ): (PENDING|CONFIRMED|CANCELLED|VOID|COMPLETED|PARTIAL|INCOME|EXPENSE|CAPEX)\b/g) ?? []).length);

  // G-4 + G-1 (mutation): the norm saved, the input unmounts before the answer, the toast comes once; back on the
  // journal the catalogue is not read again.
  await go(p, '/registry/tasks');
  const input = p.getByRole('textbox', { name: 'Norma — adambaşı/gün: Kölgələmə toru' });
  await input.fill('450');
  await p.evaluate(() => {
    window.__slowNorm = true;
  });
  await input.blur();
  await go(p, '/audit');
  await p.waitForTimeout(2500);
  show(tag('N puts'), log.puts);
  show(tag('N toasts'), (await p.getByText(/^Yadda saxlanıldı/).allInnerTexts()).map((x) => x.trim()));
  show(tag('K fields after write + back'), log.fields);
  show(tag('W document width'), await docWidth(p));
  show(tag('bad'), log.bad);
  show(tag('console errors'), log.console);
  await context.close();
}

async function backend() {
  const APP = 'http://localhost:5180';
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await context.newPage();
  const log = record(p);
  await login(p, APP, 'sahib@shoomla.az');
  for (const w of [1280, 390]) {
    const tag = (x) => `B${w} ${x}`;
    if (w === 390) await p.setViewportSize({ width: 390, height: 844 });
    await go(p, w === 1280 ? '/audit' : '/');
    if (w === 390) await go(p, '/audit');
    show(tag('K fields after load'), log.fields);
    for (const word of ['Gözləyir', 'Məbləğ', 'giriş', `${now.getDate()}.${now.getMonth() + 1}.${now.getFullYear()}`]) {
      log.lists.length = 0;
      await search(p, word);
      const url = log.lists.at(-1);
      show(tag(`S «${word}» sent`), url ? keysOf(url) : 'no read');
      show(tag(`S «${word}» count`), await count(p));
    }
    await search(p, '');
    const bax = p.getByRole('button', { name: /Bax/ }).first();
    if (await bax.count()) {
      await bax.click();
      await settle(p, 600);
      await p.keyboard.press('Escape');
      await settle(p, 400);
    }
    show(tag('K fields after detail'), log.fields);
    await p.getByRole('button', { name: 'İxrac' }).click();
    await settle(p);
    await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
    await settle(p);
    await p.getByRole('button', { name: 'Ləğv et' }).click();
    await settle(p, 1200);
    show(tag('K fields after drawer cancel'), log.fields);
    show(tag('W document width'), await docWidth(p));
  }
  show('B bad', log.bad);
  show('B console errors', log.console);
  await context.close();
}

try {
  if (part === 'backend') await backend();
  else await mock();
} finally {
  await browser.close();
}
