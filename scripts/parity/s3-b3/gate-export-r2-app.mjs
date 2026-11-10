// S3 B3 part 2 gate round 2 (app side, dev server 5173 + MSW): re-check of round 1 G-1 .. G-9 and every control that
// reads the changed data / helper: the Maliyyə header «İxrac» on every tab (style, type, hint), on Ziyan with each
// filter (hint = journal = file, header and «CSV» equal), no stray opening after tab / farm switches; the count after
// journal changes (add, value, delete) and filter changes; «Sətirlər sayılır…»; file quantities (decimal, >= 1 000,
// tree loss >= 1 000 pushed into the MSW db); the file date at 01:30 Baku; roles.
// Usage: node scripts/parity/s3-b3/gate-export-r2-app.mjs [width] [part: all|tabs|ziyan|stray|stale|qty|date|roles]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();

async function login(email = 'sahib@shoomla.az', path = '/finance?tab=write-offs', ctx = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true, ...ctx.options });
  await context.addInitScript(() => {
    window.__gate = { rules: [], hits: [] };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/exports')) window.__gate.hits.push(url.replace(/^.*\/v1/, ''));
      const rule = window.__gate.rules.find((r) => url.includes(r.match) && !(r.not && url.includes(r.not)));
      if (rule?.delay) await new Promise((r) => setTimeout(r, rule.delay));
      return original(input, init);
    };
  });
  const p = await context.newPage();
  if (ctx.fixed) await p.clock.setFixedTime(ctx.fixed);
  await p.goto(`http://localhost:5173${path}`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  return p;
}
const gate = (p, rules) => p.evaluate((rules) => { window.__gate.rules = rules; window.__gate.hits = []; }, rules);
const hits = (p) => p.evaluate(() => window.__gate.hits);
const drawer = (p) => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const csv = (p) => p.getByTitle('Ziyan jurnalını CSV kimi yüklə — filtrə tabedir');
const hdr = (p) => p.locator('main, body').getByRole('button', { name: /^İxrac$/ }).first();
const hint = (p) => drawer(p).locator('p').filter({ hasText: /sətir\./ }).innerText().catch(() => null);
const body = (p) => drawer(p).innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean)).catch(() => null);
const btn = (p) =>
  drawer(p).getByRole('button', { name: 'İxrac et' }).evaluate((b) => (b.disabled ? 'disabled' : 'enabled')).catch(() => null);
const journal = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('section button.absolute')].map((b) => b.parentElement.innerText.split('\n').map((t) => t.trim()).filter(Boolean)),
  );
const cancel = async (p) => { await drawer(p).getByRole('button', { name: 'Ləğv et' }).click(); await p.waitForTimeout(300); };
const hdrStyle = (p) =>
  hdr(p).evaluate((b) => {
    const c = getComputedStyle(b); const r = b.getBoundingClientRect();
    return `${b.innerText.trim()} ${b.disabled ? 'disabled' : 'enabled'} title=${b.closest('[title]')?.getAttribute('title') ?? ''} ${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding} r ${c.borderRadius} border ${c.borderTopColor} bg ${c.backgroundColor} gap ${c.gap} cursor ${c.cursor}`;
  }).catch((e) => `ERR ${e.message.slice(0, 80)}`);

async function download(p) {
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 6000 }).catch(() => null),
    drawer(p).getByRole('button', { name: 'İxrac et' }).click(),
  ]);
  if (!dl) return null;
  const raw = readFileSync(await dl.path());
  const text = raw.toString('utf8').replace(/^﻿/, '');
  return { name: dl.suggestedFilename(), rows: text.split('\r\n').map((l) => l.slice(1, -1).split('";"')) };
}
const count = (h) => (h ? Number(/ · (\d+) sətir/.exec(h)?.[1]) : null);

/** Open the drawer from the header, read the hint, download, compare to the journal; then the same hint from «CSV». */
async function viaHeader(p, tag) {
  await p.waitForTimeout(900);
  const shown = await journal(p);
  await hdr(p).click();
  await p.waitForTimeout(800);
  const type = await drawer(p).getByRole('combobox').inputValue().catch(() => null);
  const h = await hint(p);
  const file = await download(p);
  await p.waitForTimeout(400);
  const fileRows = file ? file.rows.slice(1) : [];
  const diffs = [];
  fileRows.forEach((r, i) => {
    const sj = (shown[i] ?? []).join(' | ');
    for (const [k, v] of [['date', r[0]], ['cat', r[1]], ['obj', r[2]], ['qty', r[4]]]) if (v && !sj.includes(v)) diffs.push(`${i}:${k}=${v} not in [${sj}]`);
  });
  await csv(p).click();
  await p.waitForTimeout(800);
  const hCsv = await hint(p);
  await cancel(p);
  show(tag, { type, journal: shown.length, hint: h, fileRows: fileRows.length, csvHintEqual: h === hCsv, diffs: diffs.slice(0, 6) });
}
async function tab(p, label) {
  const t = p.getByRole('tab', { name: label }).or(p.getByRole('button', { name: label, exact: true }));
  if (!(await t.first().isVisible().catch(() => false))) {
    await p.getByRole('button', { name: /Daha çox/ }).first().click();
    await p.waitForTimeout(300);
    await p.getByRole('menuitem', { name: label }).or(p.getByRole('menuitemradio', { name: label })).or(p.getByRole('tab', { name: label })).or(p.getByText(label, { exact: true })).first().click();
  } else await t.first().click();
  await p.waitForTimeout(900);
}
async function farm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı|Bütün bağlar/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByRole('option', { name }).or(p.getByRole('menuitemradio', { name })).or(p.getByText(name, { exact: true })).first().click();
  await p.waitForTimeout(1200);
}

if (part === 'all' || part === 'tabs') {
  const p = await login('sahib@shoomla.az', '/finance');
  for (const [label, id] of [['Gəlir', 'income'], ['Məsrəf', 'opex'], ['Kassa', 'cash'], ['Maya', 'cost-price'], ['Sərmayə', 'capex'], ['Göndərmələr', 'shipments'], ['Saxlama lotları', 'storage-lots'], ['Ziyan', 'write-offs']]) {
    await p.goto(`http://localhost:5173/finance${id === 'income' ? '' : `?tab=${id}`}`);
    await p.waitForTimeout(1500);
    const style = await hdrStyle(p);
    await hdr(p).click().catch(() => {});
    await p.waitForTimeout(900);
    const type = await drawer(p).getByRole('combobox').inputValue().catch(() => null);
    const lines = (await body(p))?.filter((l) => /hələ qurulmayıb|sətir|sayılır/.test(l));
    show(`T ${label}`, { style, type, lines, export: await btn(p) });
    if (await drawer(p).count()) await cancel(p);
  }
  // The header button box next to the primary at this width.
  const boxes = await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(İxrac|Yeni qeyd)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} x${Math.round(r.x)} y${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
  show('T boxes on Ziyan', boxes);
  await p.context().close();
}

if (part === 'all' || part === 'ziyan') {
  const p = await login();
  await viaHeader(p, 'Z0 header, no filter');
  await p.getByRole('button', { name: /^Material/ }).first().click();
  await viaHeader(p, 'Z1 header, chip Material');
  await p.getByRole('button', { name: /^Material/ }).first().click();
  await p.getByLabel('axtar: obyekt, səbəb, kim…').fill('şaxta');
  await viaHeader(p, 'Z2 header, search şaxta');
  await p.getByLabel('axtar: obyekt, səbəb, kim…').fill('');
  await p.getByLabel('Başlanğıc tarix').fill('2026-04-01');
  await p.getByLabel('Son tarix').fill('2026-04-30');
  await viaHeader(p, 'Z3 header, dates April');
  await p.getByLabel('Başlanğıc tarix').fill('2026-08-01');
  await p.getByLabel('Son tarix').fill('2026-04-01');
  await viaHeader(p, 'Z4 header, reversed range');
  await p.getByLabel('Başlanğıc tarix').fill('');
  await p.getByLabel('Son tarix').fill('');
  await p.getByLabel('axtar: obyekt, səbəb, kim…').fill('zzzz-yox');
  await viaHeader(p, 'Z5 header, empty result');
  await p.getByLabel('axtar: obyekt, səbəb, kim…').fill('');
  // Typed and the header clicked at once (before the 300 ms debounce).
  await p.waitForTimeout(800);
  await p.getByLabel('axtar: obyekt, səbəb, kim…').fill('şaxta');
  await hdr(p).click();
  await p.waitForTimeout(900);
  show('Z6 header at once after typing: hint', await hint(p));
  await cancel(p);
  await p.getByLabel('axtar: obyekt, səbəb, kim…').fill('');
  await farm(p, 'Bütün bağlar');
  await viaHeader(p, 'Z7 header, Bütün bağlar');
  await p.context().close();
}

if (part === 'all' || part === 'stray') {
  const p = await login();
  await hdr(p).click();
  await p.waitForTimeout(600);
  await cancel(p);
  await tab(p, 'Gəlir');
  show('S1 Gəlir after Ziyan header: open', await drawer(p).count());
  await tab(p, 'Ziyan');
  show('S2 back on Ziyan: open', await drawer(p).count());
  await farm(p, 'Bütün bağlar');
  show('S3 farm switch on Ziyan: open', await drawer(p).count());
  await tab(p, 'Gəlir');
  await hdr(p).click();
  await p.waitForTimeout(600);
  show('S4 header on Gəlir: type', await drawer(p).getByRole('combobox').inputValue().catch(() => null));
  await cancel(p);
  await tab(p, 'Ziyan');
  show('S5 Ziyan after Gəlir header: open', await drawer(p).count());
  await hdr(p).dblclick();
  await p.waitForTimeout(800);
  show('S6 header double click: dialogs', await p.getByRole('dialog').count());
  await cancel(p);
  show('S7 after Ləğv et: dialogs', await p.getByRole('dialog').count());
  // Escape on the header-opened drawer; outside click.
  await hdr(p).click();
  await p.waitForTimeout(600);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('S8 Escape keeps it', await drawer(p).count());
  await p.mouse.click(10, 450);
  await p.waitForTimeout(400);
  show('S9 outside click closes', await drawer(p).count());
  // Header while a row detail is open is not reachable (modal); header on Ziyan while the journal fails.
  await p.context().close();
}

if (part === 'all' || part === 'stale') {
  const p = await login();
  const open = async (how) => {
    await (how === 'hdr' ? hdr(p) : csv(p)).click();
    await p.waitForTimeout(120);
    const early = (await body(p))?.filter((l) => /sətir|sayılır/.test(l));
    await p.waitForTimeout(1000);
    const h = await hint(p);
    return { early, hint: h, n: count(h) };
  };
  const a = await open('csv');
  show('C0 csv first', a);
  await cancel(p);
  async function add(q, unit, value) {
    await p.getByRole('button', { name: 'Yeni qeyd' }).click();
    await p.waitForTimeout(500);
    const d = p.getByRole('dialog', { name: 'Ziyan qeydi' });
    await d.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('OTHER');
    await d.getByRole('textbox', { name: /Nə zərər gördü/ }).fill(`Gate ${q} ${unit}`);
    await d.getByRole('textbox', { name: /^Miqdar/ }).fill(q);
    await d.getByRole('textbox', { name: /^Vahid/ }).fill(unit);
    if (value) await d.getByRole('textbox', { name: /^Dəyər/ }).fill(value);
    await d.getByRole('button', { name: 'Qeyd et' }).click();
    await p.waitForTimeout(1200);
  }
  await add('0,5', 'litr', '47,5');
  await add('1500', 'ədəd', '');
  await add('1234,567', 'kq', '');
  await add('7', '', '');
  const b = await open('hdr');
  show('C1 header right after 4 adds (journal rows)', { ...b, journal: (await journal(p)).length });
  const file = await download(p);
  show('C2 file gate rows', file?.rows.filter((r) => /Gate/.test(r[2])).map((r) => [r[2], r[4], r[5]]));
  show('C2 journal gate rows', (await journal(p)).filter((r) => /Gate/.test(r.join(' '))).map((r) => r.join(' | ')));
  // Value set on a row that had none: count stays, value column follows.
  const row = p.locator('section button.absolute').filter({ hasText: '' });
  const target = (await journal(p)).findIndex((r) => r.some((x) => /Gate 1500/.test(x)));
  const valueBtn = p.locator('section').getByRole('button', { name: /₼ dəyər/ }).first();
  if (await valueBtn.count()) {
    await valueBtn.click();
    await p.waitForTimeout(500);
    const vd = p.getByRole('dialog').last();
    await vd.getByRole('textbox').first().fill('12');
    await vd.getByRole('button', { name: /Yadda saxla|Saxla|Qeyd et/ }).first().click();
    await p.waitForTimeout(1200);
  }
  const c = await open('csv');
  const f2 = await download(p);
  show('C3 after value set: hint n / file valued rows', [c.n, f2?.rows.slice(1).filter((r) => r[5]).length, target, await row.count() > 0]);
  // Delete one Gate row through its detail.
  await p.getByRole('button', { name: 'Gate 7 — sil' }).click();
  await p.waitForTimeout(600);
  await p.getByRole('dialog', { name: 'Silinsin?' }).getByRole('button', { name: 'Sil', exact: true }).click();
  await p.waitForTimeout(1500);
  show('C4 delete toast', await p.locator('[data-toast]').allInnerTexts().catch(() => []));
  const d = await open('hdr');
  show('C4 after delete: header hint / journal rows', [d, (await journal(p)).length]);
  // Type switch away and back: count read again.
  await drawer(p).getByRole('combobox').selectOption('fin');
  await p.waitForTimeout(200);
  await drawer(p).getByRole('combobox').selectOption('ziyan');
  await p.waitForTimeout(80);
  const early = (await body(p))?.filter((l) => /sətir|sayılır/.test(l));
  await p.waitForTimeout(900);
  show('C5 type switch back: early / hint / preview hits', [early, await hint(p), (await hits(p)).filter((h) => h.includes('preview')).length]);
  await cancel(p);
  // Filter changed after the reopen.
  await p.getByRole('button', { name: /^Digər/ }).first().click();
  await p.waitForTimeout(900);
  const e = await open('hdr');
  show('C6 chip Digər via header: hint n / journal rows', [e.n, (await journal(p)).length]);
  await cancel(p);
  // Slow preview: the counting line style while it waits.
  await gate(p, [{ match: '/exports/preview', delay: 2500 }]);
  await hdr(p).click();
  await p.waitForTimeout(400);
  const counting = await drawer(p).locator('p').filter({ hasText: 'Sətirlər sayılır' }).evaluate((x) => {
    const c = getComputedStyle(x); const r = x.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize} ${c.color} bg ${c.backgroundColor} border ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding}`;
  }).catch(() => null);
  show('C7 counting line / export btn', [counting, await btn(p)]);
  await p.waitForTimeout(2600);
  const hintBox = await drawer(p).locator('p').filter({ hasText: /sətir\./ }).evaluate((x) => {
    const c = getComputedStyle(x); const r = x.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize} ${c.color} bg ${c.backgroundColor} border ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding}`;
  }).catch(() => null);
  show('C7 hint box after / export btn', [hintBox, await btn(p)]);
  await gate(p, []);
  await p.context().close();
}

if (part === 'all' || part === 'qty') {
  const p = await login();
  // A tree loss of 1 500 and of 12 345 in the MSW db (same module instance as the handlers under Vite dev).
  const pushed = await p.evaluate(async () => {
    // The handlers' own instance: the URL the app loaded (Vite adds `?t=` after an HMR update).
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n)) ?? '/src/mocks/db.ts';
    const { db } = await import(url);
    const base = db.losses.find((l) => l.id === 'ls-e2-1');
    db.losses.push({ ...base, id: 'ls-gate-1', qty: 1500, lossDate: '2026-10-05', reason: 'Gate böyük', createdAt: '2026-10-05T09:00:00.000Z' });
    db.losses.push({ ...base, id: 'ls-gate-2', qty: 12345, lossDate: '2026-10-06', reason: 'Gate çox böyük', createdAt: '2026-10-06T09:00:00.000Z' });
    return db.losses.length;
  });
  await csv(p).click();
  await p.waitForTimeout(900);
  const h = await hint(p);
  const file = await download(p);
  show('Q1 losses / hint / file tree rows', [pushed, h, file?.rows.filter((r) => /ağac$/.test(r[4])).map((r) => [r[0], r[4], r[6]])]);
  // The separator character (prototype `thou`: U+0020).
  show('Q1 separator code points', file?.rows.filter((r) => /^\d+\D\d{3} ağac$/.test(r[4])).map((r) => r[4].codePointAt(r[4].length - 9).toString(16)));
  // The journal's own text for them, after a refetch (tab away and back after the 30 s stale time is too long: reload
  // the query through a filter change instead).
  await p.getByRole('button', { name: /^Ağac itkisi/ }).first().click();
  await p.waitForTimeout(1200);
  show('Q2 journal tree rows', (await journal(p)).map((r) => r.join(' | ')));
  await p.context().close();
}

if (part === 'all' || part === 'date') {
  // 01:30 in Baku on 2026-11-10 is 21:30 UTC on 2026-11-09: the file must carry the local day.
  const p = await login('sahib@shoomla.az', '/finance?tab=write-offs', { options: { timezoneId: 'Asia/Baku' }, fixed: new Date('2026-11-09T21:30:00Z') });
  await csv(p).click();
  await p.waitForTimeout(900);
  const file = await download(p);
  show('D1 tz / now / file name', [await p.evaluate(() => [Intl.DateTimeFormat().resolvedOptions().timeZone, new Date().toString()]), file?.name]);
  await p.context().close();
}

if (part === 'all' || part === 'roles') {
  for (const who of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni']) {
    const p = await login(`${who}@shoomla.az`);
    const url = p.url().replace('http://localhost:5173', '');
    let out = { url };
    if (url.startsWith('/finance')) {
      out.header = await hdrStyle(p);
      await hdr(p).click().catch(() => {});
      await p.waitForTimeout(900);
      out.type = await drawer(p).getByRole('combobox').inputValue().catch(() => null);
      out.hint = await hint(p);
      const file = await download(p).catch(() => null);
      out.file = file ? [file.name, file.rows[0].length, file.rows.length - 1] : null;
      out.toast = await p.locator('[data-toast]').allInnerTexts().catch(() => []);
    }
    show(`R ${who}`, out);
    await p.context().close();
  }
}
await browser.close();
