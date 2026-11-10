// S3 B3 part 2 gate round 1 (app side, dev server 5173 + MSW): Ziyan «CSV» → «Hesabat ixracı». Every journal filter
// (chip, search, dates, reversed range, «Bütün bağlar», empty result) with the hint count and the file compared row by
// row to the journal on screen; failed / slow preview and file (fetch gate: MSW answers in the service worker, so
// page.route never sees it); double click; Escape / outside click / ×; type switch and back; roles; 390.
// Usage: node scripts/parity/s3-b3/gate-export-app.mjs [width] [part: all|filters|fail|ui|roles]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();

async function login(email = 'sahib@shoomla.az', path = '/finance?tab=write-offs') {
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  await context.addInitScript(() => {
    window.__gate = { rules: [], hits: [] };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
      if (url.includes('/exports')) window.__gate.hits.push(`${method} ${url.replace(/^.*\/v1/, '')}`);
      const rule = window.__gate.rules.find((r) => url.includes(r.match) && !(r.not && url.includes(r.not)));
      if (rule) {
        if (rule.delay) await new Promise((r) => setTimeout(r, rule.delay));
        if (rule.fail) {
          return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate', requestId: 'gate' } }), {
            status: rule.fail,
            headers: { 'content-type': 'application/json' },
          });
        }
      }
      return original(input, init);
    };
  });
  const p = await context.newPage();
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
const toasts = (p) => p.locator('[data-toast]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' ').trim())).catch(() => []);
const hint = (p) => drawer(p).locator('p').filter({ hasText: /sətir\./ }).innerText().catch(() => null);
const body = (p) => drawer(p).innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean)).catch(() => null);
const exportBtn = (p) =>
  drawer(p).getByRole('button', { name: 'İxrac et' }).evaluate((b) => `${b.disabled ? 'disabled' : 'enabled'}${b.getAttribute('aria-busy') === 'true' ? ' busy' : ''} ${getComputedStyle(b).backgroundColor}`).catch(() => null);

/** The journal rows on screen: date, chip, object, quantity (the row's own text lines). */
const journal = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('section button.absolute')].map((b) => b.parentElement.innerText.split('\n').map((t) => t.trim()).filter(Boolean)),
  );

async function download(p) {
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 6000 }).catch(() => null),
    drawer(p).getByRole('button', { name: 'İxrac et' }).click(),
  ]);
  if (!dl) return null;
  const raw = readFileSync(await dl.path());
  const text = raw.toString('utf8').replace(/^﻿/, '');
  const rows = text.split('\r\n').map((l) => l.slice(1, -1).split('";"'));
  return { name: dl.suggestedFilename(), bom: raw[0] === 0xef, rows };
}

/** Open the drawer, read the hint, download, compare the file to the journal on screen. */
async function check(p, tag) {
  await p.waitForTimeout(900);
  const shown = await journal(p);
  await csv(p).click();
  await p.waitForTimeout(800);
  const h = await hint(p);
  const file = await download(p);
  await p.waitForTimeout(400);
  const fileRows = file ? file.rows.slice(1) : [];
  const diffs = [];
  fileRows.forEach((r, i) => {
    const s = shown[i] ?? [];
    const sj = s.join(' | ');
    // date, object, quantity of the file row must be on the screen row
    for (const [k, v] of [['date', r[0]], ['cat', r[1]], ['obj', r[2]], ['qty', r[4]]]) if (v && !sj.includes(v)) diffs.push(`${i}:${k}=${v} not in [${sj}]`);
  });
  show(tag, { journal: shown.length, hint: h, fileRows: fileRows.length, open: await drawer(p).count(), diffs: diffs.slice(0, 6) });
  return { shown, file };
}
async function setSearch(p, v) { await p.getByLabel('axtar: obyekt, səbəb, kim…').fill(v); }
async function setDates(p, from, to) {
  await p.getByLabel('Başlanğıc tarix').fill(from);
  await p.getByLabel('Son tarix').fill(to);
}
async function clear(p) {
  const b = p.getByRole('button', { name: 'Təmizlə' });
  if (await b.count()) await b.click();
  await p.waitForTimeout(500);
}

if (part === 'all' || part === 'filters') {
  const p = await login();
  const first = await check(p, 'F0 no filter (Quba)');
  show('F0 file name / bom / header', [first.file?.name, first.file?.bom, first.file?.rows[0]]);
  show('F0 file rows', first.file?.rows.slice(1));
  show('F0 journal rows', first.shown);
  await p.getByRole('button', { name: /^Material/ }).first().click();
  await check(p, 'F1 chip Material');
  await p.getByRole('button', { name: /^Material/ }).first().click();
  await p.getByRole('button', { name: /^Ağac itkisi/ }).first().click();
  await check(p, 'F2 chip Ağac itkisi');
  await clear(p);
  await setSearch(p, 'PARSINKA');
  await check(p, 'F3 search PARSINKA');
  await setSearch(p, 'şaxta');
  await check(p, 'F4 search şaxta');
  await clear(p);
  await setDates(p, '2026-04-01', '2026-04-30');
  await check(p, 'F5 dates April');
  await setDates(p, '2026-08-01', '2026-04-01');
  await p.waitForTimeout(600);
  show('F6 reversed badge', await p.getByText('Aralıq tərsdir').count());
  await check(p, 'F6 reversed range');
  await clear(p);
  await setSearch(p, 'zzzz-yox');
  const empty = await check(p, 'F7 empty result');
  show('F7 empty file', empty.file?.rows);
  await clear(p);
  // Search typed and «CSV» clicked at once (before the 300 ms debounce).
  await p.getByLabel('axtar: obyekt, səbəb, kim…').fill('Parsinka');
  await csv(p).click();
  await p.waitForTimeout(900);
  show('F8 CSV at once after typing: field / hint', [await p.getByLabel('axtar: obyekt, səbəb, kim…').inputValue(), await hint(p)]);
  await drawer(p).getByRole('button', { name: 'Ləğv et' }).click();
  await clear(p);
  // «Bütün bağlar».
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByRole('option', { name: /Bütün bağlar/ }).or(p.getByRole('menuitemradio', { name: /Bütün bağlar/ })).or(p.getByText('Bütün bağlar', { exact: true })).first().click();
  await p.waitForTimeout(1200);
  const all = await check(p, 'F9 Bütün bağlar');
  show('F9 file rows', all.file?.rows.slice(1));
  await p.context().close();
}

if (part === 'all' || part === 'fail') {
  const p = await login();
  // Preview fails.
  await gate(p, [{ match: '/exports/preview', fail: 500 }]);
  await csv(p).click();
  await p.waitForTimeout(1500);
  show('E1 preview 500: body / button', [await body(p), await exportBtn(p)]);
  await gate(p, []);
  const retry = drawer(p).getByRole('button', { name: /Yenidən|Təkrar/ });
  if (await retry.count()) { await retry.first().click(); await p.waitForTimeout(900); }
  show('E2 after retry: hint / button', [await hint(p), await exportBtn(p)]);
  await drawer(p).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  // Slow preview: what shows while it loads.
  await gate(p, [{ match: '/exports/preview', delay: 2500 }]);
  await p.getByRole('button', { name: /^Material/ }).first().click();
  await p.waitForTimeout(700);
  await csv(p).click();
  await p.waitForTimeout(500);
  show('E3 slow preview at 0.5 s: body / button', [await body(p), await exportBtn(p)]);
  await p.waitForTimeout(2600);
  show('E3 slow preview done: hint', await hint(p));
  // Slow file + double click + Escape / Ləğv et / × / outside meanwhile.
  await gate(p, [{ match: '/exports', not: 'preview', delay: 2000 }]);
  const dlP = p.waitForEvent('download', { timeout: 6000 }).catch(() => null);
  await drawer(p).getByRole('button', { name: 'İxrac et' }).dblclick();
  await p.waitForTimeout(250);
  show('E4 during file: button / Ləğv et disabled', [await exportBtn(p), await drawer(p).getByRole('button', { name: 'Ləğv et' }).isDisabled()]);
  await p.keyboard.press('Escape');
  await drawer(p).getByRole('button', { name: 'Bağla' }).click({ force: true }).catch(() => {});
  await p.mouse.click(20, 450);
  await p.waitForTimeout(200);
  show('E4 open after Escape / × / outside during file', await drawer(p).count());
  const dl = await dlP;
  await p.waitForTimeout(500);
  show('E4 hits / download / open / toasts', [await hits(p), dl?.suggestedFilename() ?? null, await drawer(p).count(), await toasts(p)]);
  // File fails.
  await gate(p, [{ match: '/exports', not: 'preview', fail: 500 }]);
  await csv(p).click();
  await p.waitForTimeout(900);
  await drawer(p).getByRole('button', { name: 'İxrac et' }).click();
  await p.waitForTimeout(900);
  show('E5 file 500: open / button / toasts', [await drawer(p).count(), await exportBtn(p), await toasts(p)]);
  await gate(p, []);
  await p.context().close();
}

if (part === 'all' || part === 'ui') {
  const p = await login();
  await csv(p).click();
  await p.waitForTimeout(800);
  const geo = await drawer(p).evaluate((d) => {
    const r = d.getBoundingClientRect();
    const sel = d.querySelector('select');
    const sc = getComputedStyle(sel);
    const note = [...d.querySelectorAll('p')].find((x) => /BOM/.test(x.innerText));
    const nc = getComputedStyle(note);
    const lab = [...d.querySelectorAll('label')].find((x) => /Hesabat tipi/.test(x.innerText));
    const lc = getComputedStyle(lab);
    const btns = [...d.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const br = b.getBoundingClientRect(); return `${b.innerText.trim() || b.getAttribute('aria-label')} ${Math.round(br.width)}x${Math.round(br.height)} ${c.fontSize}/${c.fontWeight} pad ${c.padding} r ${c.borderRadius}`; });
    const title = d.querySelector('h2');
    return {
      box: [Math.round(r.x), Math.round(r.width), Math.round(r.height)],
      title: title && `${getComputedStyle(title).fontSize}/${getComputedStyle(title).fontWeight}`,
      select: `${Math.round(sel.getBoundingClientRect().width)}x${Math.round(sel.getBoundingClientRect().height)} ${sc.fontSize} pad ${sc.padding} r ${sc.borderRadius} border ${sc.borderTopColor}`,
      label: `${lc.fontSize}/${lc.fontWeight} ${lc.color} mb ${lc.marginBottom}`,
      note: `${nc.fontSize} ${nc.color} lh ${nc.lineHeight}`,
      btns,
    };
  });
  show('U1 geometry', geo);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('U2 open after Escape', await drawer(p).count());
  const sel = drawer(p).getByRole('combobox');
  for (const t of ['fin', 'fw', 'maya', 'mayaiz', 'audit', 'anbar', 'cilame', 'kvartal', 'tabel']) {
    await sel.selectOption(t);
    await p.waitForTimeout(250);
    const lines = await body(p);
    show(`U3 ${t}`, [lines.filter((l) => /hələ qurulmayıb|sətir\./.test(l)), await exportBtn(p)]);
  }
  await sel.selectOption('ziyan');
  await p.waitForTimeout(600);
  show('U4 back to ziyan: hint / button / hits', [await hint(p), await exportBtn(p), await hits(p)]);
  await drawer(p).getByRole('button', { name: 'Bağla' }).click();
  await p.waitForTimeout(400);
  show('U5 × closes', await drawer(p).count());
  await csv(p).click();
  await p.waitForTimeout(600);
  show('U6 reopened type (after leaving it on ziyan)', await drawer(p).getByRole('combobox').inputValue());
  await sel.selectOption('fin');
  await drawer(p).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  await csv(p).click();
  await p.waitForTimeout(600);
  show('U7 reopened after leaving fin', await drawer(p).getByRole('combobox').inputValue());
  await p.mouse.click(10, 450);
  await p.waitForTimeout(400);
  show('U8 outside click closes', await drawer(p).count());
  // Header «İxrac» on the Ziyan tab.
  const hdr = p.getByRole('button', { name: /^İxrac$/ });
  show('U9 header İxrac', await hdr.evaluateAll((bs) => bs.map((b) => `${b.disabled ? 'disabled' : 'enabled'} title=${b.closest('[title]')?.getAttribute('title') ?? ''}`)));
  // Focus on open, Tab order.
  await csv(p).focus();
  await p.keyboard.press('Enter');
  await p.waitForTimeout(600);
  const focus = [];
  for (let i = 0; i < 5; i += 1) {
    focus.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName} ${(a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 20)}`; }));
    await p.keyboard.press('Tab');
  }
  show('U10 focus / Tab order', focus);
  await p.context().close();
}

if (part === 'all' || part === 'roles') {
  for (const who of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni']) {
    const p = await login(`${who}@shoomla.az`);
    const nav = await p.getByRole('link', { name: 'Maliyyə' }).count();
    const btn = await csv(p).count();
    let out = { url: p.url().replace('http://localhost:5173', ''), nav, csv: btn };
    if (btn) {
      await csv(p).click();
      await p.waitForTimeout(900);
      const opts = await drawer(p).getByRole('combobox').evaluate((s) => [...s.options].map((o) => o.value)).catch(() => null);
      out = { ...out, options: opts?.length, hint: await hint(p), body: (await body(p))?.slice(-3) };
      const file = await download(p).catch(() => null);
      out.file = file ? [file.name, file.rows[0].length, file.rows.length - 1] : null;
    }
    show(`R ${who}`, out);
    await p.context().close();
  }
}
await browser.close();
