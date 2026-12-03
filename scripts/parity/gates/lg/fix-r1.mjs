// Gate LG round 1 fixes: live re-run of the fixed elements (G-1 change line / file / detail, G-2 card frame, G-4 the
// writer as actor and the built modules' rows) on the prototype, the mock app and the real backend app.
// Usage (repo root):
//   SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/gates/lg/fix-r1.mjs proto <width>
//   timeout 280 node scripts/parity/gates/lg/fix-r1.mjs mock     (1280, then 390 in the same context; sahib, menecer, baxis)
//   timeout 280 node scripts/parity/gates/lg/fix-r1.mjs backend  (ONE sahib login on 5180, in-app navigation only, no head
//                                                                 click, no write; 1280 then 390 in the same session)
// Outputs: redirect to scripts/parity/gates/lg/out/fix-r1-<part>.txt. Writes only into the mock page's own db (mock part).
import { readFile } from 'node:fs/promises';
import { launch } from '../bg5/lock.mjs';

const part = process.argv[2] ?? 'mock';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const settle = async (p, ms = 700) => {
  await p.waitForLoadState('networkidle').catch(() => {});
  await wait(p, ms);
};
async function step(tag, fn) {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
  }
}

/** The card frame: box, padding / border, title, heads, the lines above the heads, the space under the last line. */
const MEASURE = `(card) => {
  const r = card.getBoundingClientRect();
  const c = getComputedStyle(card);
  const leaves = [...card.querySelectorAll('*')].filter((e) => e.childElementCount === 0);
  const title = leaves.find((e) => e.textContent.trim() === 'Audit qeydinin təfsilatı')?.getBoundingClientRect();
  const heads = leaves.filter((e) => /^(Qeyd|Dəyişiklik — təfərrüat)$/i.test(e.textContent.trim()));
  const firstHead = heads[0]?.getBoundingClientRect();
  const lines = [...card.querySelectorAll('*')].flatMap((e) => {
    const s = getComputedStyle(e);
    const b = e.getBoundingClientRect();
    const out = [];
    if (s.borderTopStyle !== 'none' && s.borderTopWidth === '1px') out.push({ y: Math.round(b.top), color: s.borderTopColor, side: 'top' });
    if (s.borderBottomStyle !== 'none' && s.borderBottomWidth === '1px') out.push({ y: Math.round(b.bottom), color: s.borderBottomColor, side: 'bottom' });
    return out;
  }).filter((l) => title && firstHead && l.y > title.top && l.y < firstHead.top);
  const lastBottom = Math.max(...[...card.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom));
  return {
    card: Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.x) + ',' + Math.round(r.y),
    padding: c.padding,
    border: c.borderTopWidth + ' / ' + c.borderBottomWidth,
    title: title ? Math.round(title.y) : null,
    heads: heads.map((h) => { const b = h.getBoundingClientRect(); return h.textContent.trim() + ' ' + Math.round(b.x) + ',' + Math.round(b.y) + ' w' + Math.round(b.width); }),
    titleToHeads: title && firstHead ? Math.round(firstHead.y - title.y) : null,
    linesBetween: lines,
    bottomGap: Math.round(r.bottom - lastBottom),
    text: card.innerText.split('\\n').filter(Boolean).slice(0, 18),
  };
}`;

async function protoRun(width) {
  const { LOGINS, openAs } = await import('../../s3-au/au-lib.mjs');
  const { nav } = await import('../../s3-lf/lf-lib.mjs');
  const browser = await launch();
  try {
    const p = await openAs(browser, width, LOGINS.sahib);
    await nav(p, width, 'Audit jurnalı');
    await wait(p, 600);
    await p.locator('main tbody tr').first().locator('button').first().click();
    await wait(p, 700);
    show(
      `P card ${width}`,
      await p.evaluate((src) => {
        const ov = [...document.querySelectorAll('div')].filter((d) => {
          const c = getComputedStyle(d);
          return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.5)';
        }).at(-1);
        return ov ? new Function(`return ${src}`)()(ov.firstElementChild) : null;
      }, MEASURE),
    );
  } finally {
    await browser.close();
  }
}

async function login(context, app, email) {
  const page = await context.newPage();
  const log = [];
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/audit' || u.pathname.startsWith('/v1/exports') || r.status() >= 400)
      log.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search.slice(0, 90)}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') log.push(`console ${m.text().split('\n')[0].slice(0, 200)}`);
  });
  await page.goto(`${app}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await settle(page, 900);
  return { page, log };
}
const flush = (tag, log) => show(`${tag} requests`, log.splice(0));
async function openAudit(p) {
  const w = p.viewportSize().width;
  if (w < 820) {
    const menu = p.getByRole('button', { name: /menyu|menu/i }).first();
    if (await menu.isVisible().catch(() => false)) {
      await menu.click();
      await wait(p, 400);
    }
  }
  const link = p.getByRole('link', { name: 'Audit jurnalı' }).first();
  if (!(await link.isVisible().catch(() => false))) return false;
  await link.click();
  await settle(p, 900);
  return true;
}
const search = (p) => p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…');
const changeCells = (p, n = 8) =>
  p.locator('main tbody tr').evaluateAll(
    (trs, n) => trs.slice(0, n).map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim()).filter((_, i) => i !== 5).join(' | ')),
    n,
  );
async function detailOf(p, index = 0) {
  await p.locator('main tbody tr').nth(index).locator('button').click();
  await wait(p, 700);
  const m = await p.evaluate((src) => {
    const d = document.querySelector('[role="dialog"]');
    return d ? new Function(`return ${src}`)()(d) : null;
  }, MEASURE);
  await p.locator('[role="dialog"] button[aria-label]').first().click();
  await wait(p, 400);
  return m;
}
/** In-page write through the app's own api client (the mock's worker answers it), as `r1-app.mjs` «W». */
const inPage = (p, fn, arg) =>
  p.evaluate(
    async ({ src, arg }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const apiUrl = names.find((x) => /\/src\/shared\/api\/apiClient\.ts(\?|$)/.test(x));
      const dbUrl = names.find((x) => /\/src\/mocks\/db\.ts(\?|$)/.test(x));
      if (!apiUrl || !dbUrl) return { error: 'module url', apiUrl, dbUrl };
      const { apiCommand } = await import(apiUrl);
      // The page's own mock db (the worker's handlers run in this page): the new record's id and stamp.
      const { db } = await import(dbUrl);
      return new Function('apiCommand', 'db', 'arg', `return (${src})(apiCommand, db, arg)`)(apiCommand, db, arg);
    },
    { src: fn.toString(), arg },
  );

async function appRun(app, isBackend) {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
    const { page: p, log } = await login(context, app, 'sahib@shoomla.az');
    for (const width of [1280, 390]) {
      await p.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await wait(p, 400);
      await step(`S ${width}`, async () => {
        show(`S ${width} nav`, await openAudit(p));
        show(`S ${width} rows (change line)`, await changeCells(p));
        show(`S ${width} title row1`, await p.locator('main tbody tr').first().locator('td').nth(4).getAttribute('title'));
        show(`S ${width} detail row1`, await detailOf(p, 0));
        flush(`S ${width}`, log);
      });
    }
    await p.setViewportSize({ width: 1280, height: 900 });
    await wait(p, 400);
    if (isBackend) {
      // The money, day and instant rows of the real journal (names of the backend's fields).
      for (const q of ['parcel', 'login', 'cancel']) {
        await step(`B search ${q}`, async () => {
          await search(p).fill(q);
          await settle(p, 1200);
          show(`B ${q} rows`, await changeCells(p, 5));
          if (await p.locator('main tbody tr').count()) show(`B ${q} detail`, (await detailOf(p, 0))?.text);
          flush(`B ${q}`, log);
        });
      }
      await search(p).fill('');
      await settle(p);
      return;
    }
    await step('X export file', async () => {
      await p.getByRole('button', { name: 'İxrac' }).first().click();
      await wait(p, 700);
      const sel = p.locator('select:visible').filter({ has: p.locator('option[value="audit"]') });
      await sel.selectOption('audit');
      await settle(p, 900);
      const [download] = await Promise.all([
        p.waitForEvent('download', { timeout: 10000 }),
        p.getByRole('button', { name: 'İxrac et' }).click(),
      ]);
      const text = await readFile(await download.path(), 'utf8');
      const lines = text.split('\r\n');
      show('X file', { name: download.suggestedFilename(), lines: lines.length });
      show('X change cells', lines.slice(1, 9).map((l) => l.split('";"')[3]));
      show('X raw codes left', lines.filter((l) => /(amount|businessDate|taskTypeId|lastLoginAt|rowSpacingCm|fileName|rowCount): /.test(l)).length);
      await settle(p, 900);
      show('X newest row', await changeCells(p, 1));
      flush('X', log);
    });
    await context.close();

    // G-4: the writer is the actor (Menecer), an edit and another module's write add their rows; roles read them.
    const c2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await c2.addInitScript(() => performance.setResourceTimingBufferSize(10000));
    const { page: m, log: mlog } = await login(c2, app, 'menecer@shoomla.az');
    await step('W writes', async () => {
      const res = await inPage(
        m,
        async (apiCommand, db) => {
          const out = {};
          const farmId = 'f1';
          await apiCommand('/parties', { method: 'POST', body: { clientUuid: crypto.randomUUID(), farmId, type: 'SUPPLIER', name: 'R1 fix tədarükçü' } });
          const record = db.parties.find((party) => party.name === 'R1 fix tədarükçü');
          out.created = record?.id ?? 'not found';
          out.author = db.auditAuthors.get(record?.id) ?? null;
          out.edited = await apiCommand(`/parties/${record.id}`, { method: 'PATCH', body: { farmId, updatedAt: record.updatedAt, phone: '+994501112233' } }).then(() => 'ok', (e) => String(e));
          out.unit = await apiCommand('/units', { method: 'POST', body: { clientUuid: crypto.randomUUID(), name: 'R1 fix vahid', shortName: 'r1f' } }).then(() => 'ok', (e) => String(e));
          out.journalTail = db.auditLog.slice(-3).map((row) => `${row.actorName} ${row.sourceModule} ${row.operation} farm=${row.farmId}`);
          return out;
        },
        null,
      );
      show('W result', res);
      // Which demo roles read the new rows (the mock's per-reader rule, this page's db).
      show(
        'W readers',
        await m.evaluate(async () => {
          const names = performance.getEntriesByType('resource').map((e) => e.name);
          const auditUrl = names.find((x) => /\/src\/mocks\/audit\.ts(\?|$)/.test(x));
          const fixUrl = names.find((x) => /\/src\/mocks\/fixtures\.ts(\?|$)/.test(x));
          if (!auditUrl || !fixUrl) return { error: 'module url', auditUrl, fixUrl };
          const { auditRows, readableBy } = await import(auditUrl);
          const { USERS } = await import(fixUrl);
          const rows = auditRows().filter((row) => /^(party_created|party_updated|unit_created)$/.test(row.operation) && /R1 fix|\+994501112233/.test(JSON.stringify(row.diff)));
          return Object.fromEntries(
            ['sahib@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'teskilat@shoomla.az', 'yeni@shoomla.az'].map((email) => {
              const user = USERS.find((u) => u.email === email);
              return [email, user ? rows.filter(readableBy(user)).map((row) => `${row.operation}/${row.actorName}`) : 'no user'];
            }),
          );
        }),
      );
      await openAudit(m);
      await search(m).fill('R1 fix');
      await settle(m, 1200);
      show('W rows (search R1 fix)', await changeCells(m, 4));
      await search(m).fill('party_updated');
      await settle(m, 1200);
      show('W rows (search party_updated)', await changeCells(m, 4));
      if (await m.locator('main tbody tr').count()) show('W detail', (await detailOf(m, 0))?.text);
      flush('W', mlog);
    });
    await c2.close();
  } finally {
    await browser.close();
  }
}

if (part === 'proto') await protoRun(Number(process.argv[3] ?? 1280));
else if (part === 'backend') await appRun('http://localhost:5180', true);
else await appRun('http://localhost:5173', false);
