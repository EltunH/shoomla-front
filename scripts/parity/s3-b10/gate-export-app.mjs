// S3 B10a gate round 1, app side (dev server 5173 + MSW): Materiallar header «İxrac» → «Anbar balansı». Button box,
// drawer box / type list / hint, Escape / outside click, double click on a slow «İxrac et» (requests and downloads
// counted), toast, the whole file (saved to GATE_OUT) compared with the screen's state counts, failed preview / file
// (fetch gate: MSW answers in the service worker, page.route never sees it), the Ziyan type picked from this drawer.
// Usage: GATE_OUT=<dir> node scripts/parity/s3-b10/gate-export-app.mjs [width] [email] [all|one] [part: main|fail]
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const scope = process.argv[4] ?? 'one';
const part = process.argv[5] ?? 'main';
const out = process.env.GATE_OUT ?? '.';
const tag = `app-${email.split('@')[0]}-${width}-${scope}`;
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
await context.addInitScript(() => {
  window.__gate = { rules: [], hits: [] };
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.includes('/exports')) window.__gate.hits.push(url.replace(/^.*\/v1/, ''));
    const rule = window.__gate.rules.find((r) => url.includes(r.match) && !(r.not && url.includes(r.not)));
    if (rule?.delay) await new Promise((r) => setTimeout(r, rule.delay));
    if (rule?.fail) return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate', requestId: 'gate' } }), { status: rule.fail, headers: { 'content-type': 'application/json' } });
    return original(input, init);
  };
});
const p = await context.newPage();
await p.goto('http://localhost:5173/materials');
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
show('A0 url / nav', [p.url(), await p.locator('nav a').allInnerTexts().then((a) => a.map((t) => t.trim()))]);
if (scope === 'all') {
  const sw = p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı/ }).first();
  if (await sw.count()) {
    await sw.click();
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await p.waitForTimeout(1200);
  } else show('A0 no farm switcher', email);
}
const gate = (rules) => p.evaluate((rules) => { window.__gate.rules = rules; window.__gate.hits = []; }, rules);
const hits = () => p.evaluate(() => window.__gate.hits);
const drawer = () => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const toasts = () => p.locator('[data-toast]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' ').trim())).catch(() => []);
const body = () => drawer().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean)).catch(() => null);
const exportBtn = () => drawer().getByRole('button', { name: 'İxrac et' }).evaluate((b) => `${b.disabled ? 'disabled' : 'enabled'}${b.getAttribute('aria-busy') === 'true' ? ' busy' : ''}`).catch(() => null);

const btn = p.getByRole('button', { name: 'İxrac', exact: true });
show('A1 header buttons', await p.evaluate(() => [...document.querySelectorAll('main button, header button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Alış)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return [b.innerText.trim(), b.title, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.padding, c.fontSize, c.fontWeight, c.borderRadius, c.color, c.backgroundColor, c.borderTopColor, c.cursor, c.gap]; })));
show('A1 title line', await p.evaluate(() => { const h = document.querySelector('h1'); const r = h?.getBoundingClientRect(); return h && [h.innerText, Math.round(r.y), Math.round(r.height)]; }));
show('A1 state cards', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(Sahədə işlək|Anbarda|Yararsız)\n/.test(b.innerText)).map((b) => b.innerText.split('\n').join(' | '))));
show('A1 groups', await p.evaluate(() => [...document.querySelectorAll('section, div')].filter((d) => /^(Sahədə işlək|Anbarda|Yararsız)\n[^\n]+\n\d+ qeyd/.test(d.innerText) && d.children.length <= 4).slice(0, 3).map((d) => d.innerText.split('\n').slice(0, 3).join(' | '))));
if (!(await btn.count())) { show('A1 no İxrac', email); await browser.close(); process.exit(0); }

if (part === 'main') {
  await gate([]);
  await btn.click();
  await drawer().getByText(/ sətir\. |hesablanır|Xəta|xəta/).first().waitFor({ timeout: 5000 }).catch(() => {});
  show('A2 drawer', await drawer().evaluate((d) => { const r = d.getBoundingClientRect(); const s = d.querySelector('select'); return { box: [Math.round(r.x), Math.round(r.width), Math.round(r.height)], value: s.value, options: [...s.options].map((o) => `${o.value}=${o.text}`) }; }));
  show('A2 body', await body());
  show('A2 preview hits', await hits());
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('A3 open after Escape', await drawer().count());
  if (width >= 960) { await p.mouse.click(40, 450); await p.waitForTimeout(300); show('A3 open after outside click', await drawer().count()); }
  if (!(await drawer().count())) { await btn.click(); await drawer().getByText(/ sətir\. /).waitFor({ timeout: 5000 }).catch(() => {}); }
  // Slow file + double click.
  await gate([{ match: '/exports?', delay: 1500 }]);
  const downloads = [];
  p.on('download', (d) => downloads.push(d));
  await drawer().getByRole('button', { name: 'İxrac et' }).dblclick();
  await p.waitForTimeout(300);
  show('A4 during file: İxrac et / Ləğv et disabled', [await exportBtn(), await drawer().getByRole('button', { name: 'Ləğv et' }).isDisabled().catch(() => null)]);
  await p.keyboard.press('Escape');
  if (width >= 960) await p.mouse.click(40, 450);
  await p.waitForTimeout(200);
  show('A4 open after Escape / outside during file', await drawer().count());
  await p.waitForTimeout(2200);
  show('A4 hits / downloads / open / toasts', [await hits(), downloads.length, await drawer().count(), await toasts()]);
  if (downloads[0]) {
    const raw = readFileSync(await downloads[0].path());
    writeFileSync(`${out}/${tag}.csv`, raw);
    const text = raw.toString('utf8');
    const lines = text.replace(/^﻿/, '').split('\r\n');
    show('A5 file', { name: downloads[0].suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, crlf: text.includes('\r\n'), lfOnly: /[^\r]\n/.test(text), rows: lines.length - 1, trailingNewline: text.endsWith('\r\n') });
    show('A5 header', lines[0]);
    const cells = lines.slice(1).map((l) => l.slice(1, -1).split('";"'));
    show('A5 columns per row', [...new Set(cells.map((c) => c.length))]);
    show('A5 states', Object.entries(cells.reduce((m, c) => { m[c[1]] = (m[c[1]] ?? 0) + 1; return m; }, {})));
    show('A5 farms', Object.entries(cells.reduce((m, c) => { m[c[2]] = (m[c[2]] ?? 0) + 1; return m; }, {})));
    show('A5 orphan column values', [...new Set(cells.map((c) => c.at(-1)))]);
    show('A5 order of states (run-length)', cells.reduce((a, c) => { if (a.at(-1)?.[0] !== c[1]) a.push([c[1], 0]); a.at(-1)[1] += 1; return a; }, []));
  }
  // Ziyan picked from the Materiallar drawer.
  await gate([]);
  await btn.click();
  await p.waitForTimeout(800);
  await drawer().getByRole('combobox').selectOption('ziyan');
  await p.waitForTimeout(1200);
  show('A6 Ziyan from Materiallar: body / button', [await body(), await exportBtn()]);
  const before = downloads.length;
  if ((await exportBtn())?.startsWith('enabled')) {
    await drawer().getByRole('button', { name: 'İxrac et' }).click();
    await p.waitForTimeout(1200);
  }
  show('A6 Ziyan file / toasts', [downloads.length - before, downloads[before]?.suggestedFilename() ?? null, await toasts()]);
  if (downloads[before]) {
    const lines = readFileSync(await downloads[before].path()).toString('utf8').replace(/^﻿/, '').split('\r\n');
    show('A6 Ziyan head / rows', [lines[0], lines.length - 1]);
  }
}

if (part === 'fail') {
  await gate([{ match: '/exports/preview', fail: 500 }]);
  await btn.click();
  await p.waitForTimeout(1500);
  show('F1 preview 500: body / button', [await body(), await exportBtn()]);
  await gate([]);
  const retry = drawer().getByRole('button', { name: /Yenidən|Təkrar/ });
  if (await retry.count()) { await retry.first().click(); await p.waitForTimeout(900); }
  show('F2 after retry: body / button', [(await body())?.filter((l) => /sətir/.test(l)), await exportBtn()]);
  await gate([{ match: '/exports?', fail: 500 }]);
  const downloads = [];
  p.on('download', (d) => downloads.push(d));
  await drawer().getByRole('button', { name: 'İxrac et' }).click();
  await p.waitForTimeout(1200);
  show('F3 file 500: open / button / downloads / toasts', [await drawer().count(), await exportBtn(), downloads.length, await toasts()]);
  await gate([{ match: '/exports/preview', delay: 2500 }]);
  await drawer().getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  await btn.click();
  await p.waitForTimeout(500);
  show('F4 slow preview at 0.5 s: body / button', [await body(), await exportBtn()]);
  await gate([]);
}
await browser.close();
