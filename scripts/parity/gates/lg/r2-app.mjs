// Gate LG round 2 (checker): re-measure the round 1 fixes G-1 (named change line / title / detail / file), G-2 (detail
// card frame) and G-4 (writer-true mock journal) on the prototype, the mock app and the real backend app.
// Usage (repo root):
//   SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/gates/lg/r2-app.mjs proto <width>
//   timeout 280 node scripts/parity/gates/lg/r2-app.mjs mock-sahib     (1280 then 390, one context)
//   timeout 280 node scripts/parity/gates/lg/r2-app.mjs mock-roles     (menecer writes + readers, muhasib, baxis)
//   timeout 280 node scripts/parity/gates/lg/r2-app.mjs backend        (ONE sahib login on 5180, in-app nav only, no head
//                                                                        click, no write; 1280 then 390)
// Outputs: redirect to scripts/parity/gates/lg/out/r2-<part>.txt. Writes only into the mock page's own in-memory db.
import { readFile } from 'node:fs/promises';
import { launch } from '../bg5/lock.mjs';

const part = process.argv[2] ?? 'mock-sahib';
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

/** The card frame and its parts (same function on the prototype card and the app dialog). */
const MEASURE = `(card) => {
  const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return Math.round(b.width) + 'x' + Math.round(b.height) + '@' + Math.round(b.x) + ',' + Math.round(b.y); };
  const r = card.getBoundingClientRect();
  const c = getComputedStyle(card);
  const all = [...card.querySelectorAll('*')];
  const leaves = all.filter((e) => e.childElementCount === 0);
  const titleEl = leaves.find((e) => e.textContent.trim() === 'Audit qeydinin təfsilatı');
  const title = titleEl?.getBoundingClientRect();
  const heads = leaves.filter((e) => /^(Qeyd|Dəyişiklik — təfərrüat)$/i.test(e.textContent.trim()));
  const tile = all.find((e) => { const b = e.getBoundingClientRect(); return Math.round(b.width) === 36 && Math.round(b.height) === 36; });
  const buttons = all.filter((e) => e.tagName === 'BUTTON');
  const xBtn = buttons.sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right).find((b) => title && Math.abs(b.getBoundingClientRect().top - title.top) < 20);
  const hair = all.flatMap((e) => {
    const s = getComputedStyle(e); const b = e.getBoundingClientRect(); const out = [];
    if (s.borderTopStyle !== 'none' && s.borderTopWidth === '1px' && s.borderTopColor === 'rgb(238, 242, 247)') out.push('top@' + Math.round(b.top));
    if (s.borderBottomStyle !== 'none' && s.borderBottomWidth === '1px' && s.borderBottomColor === 'rgb(238, 242, 247)') out.push('bottom@' + Math.round(b.bottom));
    return out;
  });
  const sections = heads.map((h) => h.parentElement);
  const lastBottom = Math.max(...all.map((e) => e.getBoundingClientRect().bottom));
  return {
    card: box(card), padding: c.padding, border: c.borderTopWidth + ' ' + c.borderTopColor + ' / ' + c.borderBottomWidth,
    radius: c.borderRadius, maxHeight: c.maxHeight, overflowY: c.overflowY, scroll: card.scrollHeight + '/' + card.clientHeight,
    title: title ? Math.round(title.x) + ',' + Math.round(title.y) + ' ' + getComputedStyle(titleEl).fontSize + '/' + getComputedStyle(titleEl).fontWeight : null,
    tile: tile ? box(tile) + ' ' + getComputedStyle(tile).backgroundColor + ' r' + getComputedStyle(tile).borderRadius : null,
    x: xBtn ? box(xBtn) : null,
    heads: heads.map((h) => h.textContent.trim() + ' ' + box(h)),
    sections: sections.map(box),
    sectionGap: sections.length === 2 ? Math.round(sections[1].getBoundingClientRect().top - sections[0].getBoundingClientRect().bottom) : null,
    titleToHeads: title && heads[0] ? Math.round(heads[0].getBoundingClientRect().y - title.y) : null,
    hairlines: hair,
    bottomGap: Math.round(r.bottom - lastBottom - parseFloat(c.borderBottomWidth)),
    text: card.innerText.split('\\n').filter(Boolean).slice(0, 30),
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
    const card = p.locator('.agri-modal-card').last();
    show(`P card ${width}`, await card.evaluate((el, src) => new Function(`return ${src}`)()(el), MEASURE));
    show(`P overlay ${width}`, await card.evaluate((el) => { const o = el.parentElement; const s = getComputedStyle(o); return { z: s.zIndex, pad: s.padding, bg: s.backgroundColor }; }));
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
      log.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search.slice(0, 110)}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') log.push(`console ${m.text().split('\n')[0].slice(0, 200)}`);
  });
  page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
  await page.goto(`${app}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await settle(page, 900);
  return { page, log };
}
const flush = (tag, log) => show(`${tag} requests`, log.splice(0));
async function openNav(p, name) {
  if (p.viewportSize().width < 820) {
    const menu = p.getByRole('button', { name: /menyu|menu/i }).first();
    if (await menu.isVisible().catch(() => false)) {
      await menu.click();
      await wait(p, 400);
    }
  }
  const link = p.getByRole('link', { name }).first();
  if (!(await link.isVisible().catch(() => false))) return false;
  await link.click();
  await settle(p, 900);
  return true;
}
const openAudit = (p) => openNav(p, 'Audit jurnalı');
const search = (p) => p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…');
const dates = (p) => p.locator('main section input[type="date"]');
const rowsText = (p, n = 8) =>
  p.locator('main tbody tr').evaluateAll(
    (trs, n) => trs.slice(0, n).map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\n/g, ' ')).filter((_, i) => i !== 5).join(' | ')),
    n,
  );
/** Row i: the «Köhnə → Yeni» cell text and its title. */
const lineOf = (p, i = 0) =>
  p.locator('main tbody tr').nth(i).locator('td').nth(4).evaluate((td) => ({ text: td.innerText.trim(), title: td.getAttribute('title') ?? td.querySelector('[title]')?.getAttribute('title') ?? null }));
const RAW = /(^|[\s·>])(status|note|amount|kind|op|name|surname|type|email|varietyId|plantDate|taskTypeId|businessDate|rowSpacingCm|treeSpacingCm|farmId|productId|lastLoginAt|fileName|rowCount): /;
async function detailOf(p, i = 0, measure = false) {
  await p.locator('main tbody tr').nth(i).locator('button').click();
  await wait(p, 700);
  const d = p.locator('[role="dialog"]');
  const m = measure
    ? await d.evaluate((el, src) => new Function(`return ${src}`)()(el), MEASURE)
    : { change: await d.evaluate((el) => [...el.querySelectorAll('section')].at(-1)?.innerText.split('\n').filter(Boolean)) };
  await p.locator('[role="dialog"] button[aria-label]').first().click();
  await wait(p, 400);
  return m;
}
async function exportFile(p) {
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
  await settle(p, 900);
  const lines = text.split('\r\n').filter(Boolean);
  return { name: download.suggestedFilename(), head: lines[0], rows: lines.slice(1).map((l) => l.split('";"')) };
}
/** In-page call through the app's api client and the page's own mock db / journal modules. */
const inPage = (p, fn, arg) =>
  p.evaluate(
    async ({ src, arg }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const find = (re) => names.find((x) => re.test(x));
      const urls = {
        api: find(/\/src\/shared\/api\/apiClient\.ts(\?|$)/),
        db: find(/\/src\/mocks\/db\.ts(\?|$)/),
        audit: find(/\/src\/mocks\/audit\.ts(\?|$)/),
        fixtures: find(/\/src\/mocks\/fixtures\.ts(\?|$)/),
      };
      if (Object.values(urls).some((u) => !u)) return { error: 'module url', urls };
      const { apiCommand } = await import(urls.api);
      const { db } = await import(urls.db);
      const audit = await import(urls.audit);
      const { USERS } = await import(urls.fixtures);
      return new Function('ctx', 'arg', `return (${src})(ctx, arg)`)({ apiCommand, db, audit, USERS }, arg);
    },
    { src: fn.toString(), arg },
  );

async function sahibMock() {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
    const { page: p, log } = await login(context, 'http://localhost:5173', 'sahib@shoomla.az');
    show('clock', new Date().toString());
    await openAudit(p);
    await dates(p).nth(0).fill('2026-01-01');
    await settle(p, 1000);
    show('T top rows (from 2026-01-01)', await rowsText(p, 4));
    await step('RAW scan', async () => {
      const all = await rowsText(p, 50);
      show('RAW scan rows / raw-coded', [all.length, all.filter((r) => RAW.test(r.split(' | ').at(-1)))]);
      show('RAW farm ids shown', all.filter((r) => /\bf[12]\b/.test(r.split(' | ').at(-1))));
    });
    for (const q of ['logi', 'work_entry_planned', 'fin_event_recorded', 'cash_operation_recorded', 'cancelled', 'voided']) {
      await step(`G1 ${q}`, async () => {
        await search(p).fill(q);
        await settle(p, 1100);
        const n = await p.locator('main tbody tr').count();
        show(`G1 ${q} count`, n);
        if (!n) return;
        const line = await lineOf(p, 0);
        show(`G1 ${q} line`, line);
        show(`G1 ${q} detail`, await detailOf(p, 0));
        const file = await exportFile(p);
        show(`G1 ${q} file row1 change`, file.rows[0]?.[3]);
        show(`G1 ${q} file==line`, file.rows[0]?.[3] === line.text);
        show(`G1 ${q} title==line`, line.title === line.text);
      });
    }
    await step('G1 export row', async () => {
      await search(p).fill('');
      await settle(p, 900);
      const before = await rowsText(p, 2);
      const file = await exportFile(p);
      show('G1 export file', { name: file.name, rows: file.rows.length });
      show('G1 export top rows after', await rowsText(p, 3));
      await search(p).fill('report');
      await settle(p, 1100);
      const line = await lineOf(p, 0);
      show('G1 export row line', line);
      show('G1 export row detail', await detailOf(p, 0));
      const f2 = await exportFile(p);
      show('G1 export row in file', f2.rows.slice(0, 2).map((r) => r[3]));
      show('G1 before', before);
    });
    for (const q of ['Məbləğ', 'Son giriş', 'login']) {
      await step(`Q ${q}`, async () => {
        await search(p).fill(q);
        await settle(p, 1100);
        show(`Q ${q} rows`, await p.locator('main tbody tr').count());
      });
    }
    await search(p).fill('');
    await settle(p, 900);
    flush('G1', log);
    await step('G2 1280', async () => {
      show('G2 1280 measure', await detailOf(p, 0, true));
      // Focus: open with Enter on «Bax», Tab x3, Escape, outside click, then × and the return.
      const bax = p.locator('main tbody tr').nth(1).locator('button');
      await bax.focus();
      await p.keyboard.press('Enter');
      await wait(p, 600);
      const where = () => p.evaluate(() => { const a = document.activeElement; return `${a?.tagName} ${a?.getAttribute('aria-label') ?? a?.textContent?.trim().slice(0, 20)} in=${!!a?.closest('[role=dialog]')}`; });
      const seq = [await where()];
      for (let i = 0; i < 3; i++) { await p.keyboard.press('Tab'); seq.push(await where()); }
      await p.keyboard.press('Shift+Tab'); seq.push(await where());
      show('G2 focus seq', seq);
      await p.keyboard.press('Escape');
      await wait(p, 400);
      show('G2 after Escape open', await p.locator('[role="dialog"]').count());
      await p.mouse.click(8, 8);
      await wait(p, 400);
      show('G2 after outside click open', await p.locator('[role="dialog"]').count());
      show('G2 body overflow', await p.evaluate(() => getComputedStyle(document.body).overflow));
      await p.locator('[role="dialog"] button[aria-label]').first().click();
      await wait(p, 500);
      show('G2 focus after ×', await p.evaluate(() => { const a = document.activeElement; const tr = a?.closest('tr'); return `${a?.tagName} ${a?.getAttribute('aria-label')} row=${tr ? [...tr.parentElement.children].indexOf(tr) : -1}`; }));
    });
    await p.setViewportSize({ width: 390, height: 844 });
    await settle(p, 800);
    await step('G2 390', async () => {
      show('G2 390 measure', await detailOf(p, 0, true));
      show('G2 390 doc width', await p.evaluate(() => document.documentElement.scrollWidth));
    });
    for (const q of ['logi', 'fin_event_recorded']) {
      await step(`G1 390 ${q}`, async () => {
        await search(p).fill(q);
        await settle(p, 1100);
        show(`G1 390 ${q} line`, await lineOf(p, 0));
        show(`G1 390 ${q} detail`, await detailOf(p, 0));
      });
    }
    // The 85vh cap at 390 x 500 with the longest change of the page.
    await step('G2 cap', async () => {
      await search(p).fill('');
      await settle(p, 900);
      await p.setViewportSize({ width: 390, height: 420 });
      await wait(p, 400);
      const m = await detailOf(p, 0, true);
      show('G2 cap 390x420', { card: m.card, maxHeight: m.maxHeight, overflowY: m.overflowY, scroll: m.scroll });
    });
    flush('G2', log);
  } finally {
    await browser.close();
  }
}

async function rolesMock() {
  const browser = await launch();
  try {
    const run = async (email, fn) => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
      await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
      const { page, log } = await login(context, 'http://localhost:5173', email);
      try {
        await fn(page, log);
      } finally {
        flush(email, log);
        await context.close();
      }
    };
    await run('menecer@shoomla.az', async (m) => {
      await step('M rows', async () => {
        await openAudit(m);
        await dates(m).nth(0).fill('2026-01-01');
        await settle(m, 1000);
        const all = await rowsText(m, 50);
        show('M rows top', all.slice(0, 4));
        show('M raw-coded', all.filter((r) => RAW.test(r.split(' | ').at(-1))));
        show('M title row1', await lineOf(m, 0));
        show('M detail row1', await detailOf(m, 0));
      });
      await step('W writes', async () => {
        const res = await inPage(m, async ({ apiCommand, db }) => {
          const out = {};
          const call = async (tag, path, init) => {
            const before = db.auditLog.length;
            const status = await apiCommand(path, init).then(() => 'ok', (e) => `ERR ${e?.status ?? ''} ${String(e?.message ?? e).slice(0, 120)}`);
            out[tag] = { status, added: db.auditLog.slice(before).map((r) => `${r.sourceModule}/${r.operation} by ${r.actorName} (${r.actorRole}) farm=${r.farmId} id=${r.sourceEntityId ? 'y' : 'n'} doc=${r.docNo} diff=${JSON.stringify(r.diff).slice(0, 100)}`) };
          };
          const farmId = 'f1';
          await call('party POST', '/parties', { method: 'POST', body: { clientUuid: crypto.randomUUID(), farmId, type: 'SUPPLIER', name: 'R2 gate tədarükçü' } });
          const party = db.parties.find((x) => x.name === 'R2 gate tədarükçü');
          out.partyAuthor = db.auditAuthors.get(party?.id) ?? null;
          await call('party PATCH', `/parties/${party.id}`, { method: 'PATCH', body: { farmId, updatedAt: party.updatedAt, phone: '+994502223344' } });
          await call('party DELETE', `/parties/${party.id}?farmId=${farmId}`, { method: 'DELETE' });
          await call('unit POST', '/units', { method: 'POST', body: { clientUuid: crypto.randomUUID(), name: 'R2 gate vahid', shortName: 'r2g' } });
          await call('fin-category POST', '/fin-categories', { method: 'POST', body: { clientUuid: crypto.randomUUID(), farmId, name: 'R2 gate xərc', type: 'EXPENSE' } });
          const parcel = db.parcels.find((x) => x.farmId === farmId && x.status === 'ACTIVE');
          const d = new Date();
          const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          await call('irrigation log POST', '/irrigation/logs', { method: 'POST', body: { clientUuid: crypto.randomUUID(), farmId, parcelId: parcel?.id, irrigatedOn: day, hoursMilli: 1500, note: 'R2 gate suvarma' } });
          await call('tara-types preview', '/tara/types/preview', { method: 'POST', body: { farmId, name: 'R2 gate', capacityKg: 10 } });
          await call('work-entries preview', '/work-entries/preview', { method: 'POST', body: { farmId } });
          await call('imports/task-types dry', '/imports/task-types', { method: 'POST', body: { farmId, dryRun: true, rows: [] } });
          return out;
        });
        for (const [k, v] of Object.entries(res)) show(`W ${k}`, v);
      });
      await step('W readers', async () => {
        show('W readers', await inPage(m, async ({ audit, USERS }) => {
          const rows = audit.auditRows().filter((row) => /R2 gate|\+994502223344/.test(JSON.stringify(row.diff)) || /party_deleted|irrigation_log_created/.test(row.operation));
          const out = { rows: rows.map((r) => `${r.sourceModule}/${r.operation} ${r.actorName} farm=${r.farmId}`), partyCreatedRows: rows.filter((r) => r.operation === 'party_created').length };
          for (const email of ['sahib@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'teskilat@shoomla.az', 'yeni@shoomla.az']) {
            const user = USERS.find((u) => u.email === email);
            out[email] = user ? rows.filter(audit.readableBy(user)).map((r) => r.operation) : 'no user';
          }
          // Seed rows still name their author; no id appears twice.
          const all = audit.auditRows();
          const ids = all.map((r) => r.id);
          out.dupIds = ids.filter((id, i) => ids.indexOf(id) !== i).slice(0, 5);
          out.seedActors = [...new Set(all.map((r) => `${r.operation}:${r.actorName ?? r.actorKind}`))].slice(0, 40);
          out.future = all.filter((r) => r.occurredAt > new Date().toISOString()).map((r) => `${r.operation} ${r.occurredAt}`);
          return out;
        }));
      });
      await step('W page', async () => {
        await search(m).fill('R2 gate');
        await settle(m, 1200);
        show('W rows R2 gate', await rowsText(m, 6));
        await search(m).fill('party_deleted');
        await settle(m, 1200);
        show('W rows party_deleted', await rowsText(m, 2));
        await search(m).fill('');
        await settle(m, 900);
        const f = await exportFile(m);
        show('W menecer export top rows after', await rowsText(m, 3));
        show('W menecer file rows', f.rows.length);
      });
      // Shared: the screens whose handlers now import ../journal.
      for (const name of ['Reyestr', 'Sahə işləri', 'Maliyyə', 'Anbar', 'Suvarma']) {
        await step(`S ${name}`, async () => {
          show(`S ${name} nav`, await openNav(m, name));
          show(`S ${name} url`, new URL(m.url()).pathname);
        });
      }
    });
    await run('muhasib@shoomla.az', async (a) => {
      await step('A write', async () => {
        const res = await inPage(a, async ({ apiCommand, db }) => {
          const before = db.auditLog.length;
          const status = await apiCommand('/fin-categories', { method: 'POST', body: { clientUuid: crypto.randomUUID(), farmId: 'f1', name: 'R2 gate mühasib', type: 'EXPENSE' } }).then(() => 'ok', (e) => `ERR ${String(e?.message ?? e).slice(0, 120)}`);
          return { status, added: db.auditLog.slice(before).map((r) => `${r.sourceModule}/${r.operation} by ${r.actorName} (${r.actorRole}) farm=${r.farmId}`) };
        });
        show('A fin-category', res);
        await openAudit(a);
        await search(a).fill('R2 gate');
        await settle(a, 1200);
        show('A rows R2 gate', await rowsText(a, 3));
        await search(a).fill('');
        await dates(a).nth(0).fill('2026-01-01');
        await settle(a, 1000);
        const all = await rowsText(a, 50);
        show('A raw-coded', all.filter((r) => RAW.test(r.split(' | ').at(-1))));
      });
    });
    await run('baxis@shoomla.az', async (b) => {
      await step('B rows', async () => {
        await openAudit(b);
        await dates(b).nth(0).fill('2026-01-01');
        await settle(b, 1000);
        const all = await rowsText(b, 50);
        show('B rows top', all.slice(0, 4));
        show('B raw-coded', all.filter((r) => RAW.test(r.split(' | ').at(-1))));
        show('B title row1', await lineOf(b, 0));
        show('B detail row1', await detailOf(b, 0));
      });
    });
  } finally {
    await browser.close();
  }
}

async function backendRun() {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const { page: p, log } = await login(context, 'http://localhost:5180', 'sahib@shoomla.az');
    await openAudit(p);
    show('B top rows', await rowsText(p, 6));
    for (const q of ['login', 'cancel', 'parcel']) {
      await step(`B ${q}`, async () => {
        await search(p).fill(q);
        await settle(p, 1300);
        const n = await p.locator('main tbody tr').count();
        show(`B ${q} count`, n);
        if (!n) return;
        const line = await lineOf(p, 0);
        show(`B ${q} line`, line);
        show(`B ${q} title==line`, line.title === line.text);
        show(`B ${q} detail`, await detailOf(p, 0));
      });
    }
    await search(p).fill('');
    await settle(p, 1000);
    flush('B G1', log);
    await step('B G2 1280', async () => show('B G2 1280 measure', await detailOf(p, 0, true)));
    await p.setViewportSize({ width: 390, height: 844 });
    await settle(p, 800);
    await step('B G2 390', async () => {
      show('B G2 390 measure', await detailOf(p, 0, true));
      show('B 390 doc width', await p.evaluate(() => document.documentElement.scrollWidth));
    });
    await step('B 390 cancel', async () => {
      await search(p).fill('cancel');
      await settle(p, 1300);
      show('B 390 cancel line', await lineOf(p, 0));
      show('B 390 cancel detail', await detailOf(p, 0));
      await search(p).fill('');
      await settle(p, 900);
    });
    flush('B G2', log);
  } finally {
    await browser.close();
  }
}

/** Sahib: a party delete (row, and what happens to the derived create row); the 85vh cap on a short window. */
async function extraMock() {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 300 } });
    await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
    const { page: p, log } = await login(context, 'http://localhost:5173', 'sahib@shoomla.az');
    await step('D delete', async () => {
      show('D', await inPage(p, async ({ apiCommand, db, audit }) => {
        const farmId = 'f1';
        await apiCommand('/parties', { method: 'POST', body: { clientUuid: crypto.randomUUID(), farmId, type: 'CUSTOMER', name: 'R2 gate silinən' } });
        const party = db.parties.find((x) => x.name === 'R2 gate silinən');
        const rowsOf = () => audit.auditRows().filter((r) => r.sourceEntityId === party.id).map((r) => `${r.operation} by ${r.actorName} diff=${JSON.stringify(r.diff)}`);
        const before = rowsOf();
        const status = await apiCommand(`/parties/${party.id}?farmId=${farmId}`, { method: 'DELETE' }).then(() => 'ok', (e) => `ERR ${String(e?.message ?? e)}`);
        return { before, status, after: rowsOf() };
      }));
    });
    await step('C cap', async () => {
      await openAudit(p);
      await search(p).fill('cancelled');
      await dates(p).nth(0).fill('2026-01-01');
      await settle(p, 1100);
      await p.locator('main tbody tr').first().locator('button').click();
      await wait(p, 700);
      show('C cap 390x300', await p.locator('[role="dialog"]').evaluate((d) => {
        const r = d.getBoundingClientRect();
        const scrollers = [d, ...d.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight; });
        const s = scrollers[0];
        if (s) s.scrollTop = s.scrollHeight;
        const last = [...d.querySelectorAll('dd')].at(-1)?.getBoundingClientRect();
        return { card: `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)}`, maxHeight: getComputedStyle(d).maxHeight, scrollers: scrollers.map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollHeight}/${e.clientHeight}`), lastValueVisible: last ? last.bottom <= r.bottom && last.top >= r.top : null };
      }));
    });
    flush('extra', log);
  } finally {
    await browser.close();
  }
}

if (part === 'proto') await protoRun(Number(process.argv[3] ?? 1280));
else if (part === 'mock-extra') await extraMock();
else if (part === 'backend') await backendRun();
else if (part === 'mock-roles') await rolesMock();
else await sahibMock();
