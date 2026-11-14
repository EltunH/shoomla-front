// S3 B20a / B20b / B20c inventory drafts (FW-14a `fw`, FW-14b `tabel`, LND-01 `kvartal`) on the prototype with the
// owner data: the header «İxrac» (box, title), the export drawer (preset type, options per role, hint), the file
// (name, BOM, header, row count, first rows), toast, drawer closed, Escape, outside click, a double click on «İxrac et».
// Maps: wiki/prototype/Field Work Journal Logic.md §7, Field Work Attendance Logic.md §7, Land Orchards Logic.md §9.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/export-proto.mjs <fw|tabel|kvartal> [width] [role] [farm]
//   [month YYYY-MM for tabel] [filter: a journal search text set before the export, fw only]
import { readFileSync } from 'node:fs';
import { chromium, openFin, show, toasts, finFarm } from '../fin-a/lib.mjs';

const kind = process.argv[2] ?? 'fw';
const width = Number(process.argv[3] ?? 1280);
const role = process.argv[4] ?? 'sahib';
const farm = process.argv[5] ?? 'Quba Bağı';
const month = process.argv[6] ?? '';
const filter = process.argv[7] ?? '';
const EMAIL = {
  sahib: 'sahib@agroshefa.az',
  operator: 'resad@agroshefa.az',
  aqronom: 'aqronom@agroshefa.az',
  baxis: 'qa-baxis@qa.az',
  muhasib: 'test@agroshefa.az',
};
const browser = await chromium.launch();
const p = await openFin(browser, width, { email: EMAIL[role], noNav: true });
try { await finFarm(p, farm); show('farm', farm); } catch { show('farm', `could not pick ${farm}`); }
if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
const label = kind === 'kvartal' ? 'Bağlar & Torpaq' : 'Sahə işləri';
const nav = p.locator('.agri-nav', { hasText: label });
if (!(await nav.count())) { show('nav', `${label} absent for ${role}`); await browser.close(); process.exit(0); }
await nav.click();
await p.waitForTimeout(900);
if (kind === 'tabel') {
  await p.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).first().click();
  await p.waitForTimeout(600);
  if (month) {
    await p.locator('input[type=month]').first().evaluate((el, v) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    }, month);
    await p.waitForTimeout(600);
    show('month input', await p.locator('input[type=month]').first().inputValue());
  }
}
if (filter) {
  await p.locator('input[placeholder="axtar: sənəd №, iş, kvartal, briqada…"]').fill(filter);
  await p.waitForTimeout(500);
  show('journal count with filter', await p.getByText(/\d+ \/ \d+ qeyd/).first().innerText().catch(() => '?'));
}
const btn = p.locator('button', { hasText: /^İxrac$/ });
show('X0 header buttons', await p.evaluate(() => {
  const head = [...document.querySelectorAll('button')].find((b) => b.offsetParent && b.innerText.trim() === 'İxrac')?.parentElement;
  return head ? [...head.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} title=${b.title}`; }) : 'no İxrac';
}));
if (!(await btn.count())) { await browser.close(); process.exit(0); }
await btn.first().click();
await p.waitForTimeout(700);
const drawer = () =>
  p.evaluate(() => {
    const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'kvartal'));
    if (!sel) return null;
    const hint = [...document.querySelectorAll('div')].filter((x) => x.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1);
    const panel = sel.closest('div[style*="position: fixed"], div[style*="position:fixed"]') ?? sel.parentElement;
    const r = panel.getBoundingClientRect();
    return { value: sel.value, options: [...sel.options].map((o) => `${o.value}=${o.text}`), hint: hint?.innerText.trim(), box: `${Math.round(r.width)}x${Math.round(r.height)}` };
  });
show('X1 drawer', await drawer());
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
show('X2 Escape keeps drawer', Boolean(await drawer()));
// Every other type's hint row count in this scope (the same drawer, picked by the select).
const counts = {};
for (const v of ['fw', 'tabel', 'kvartal']) {
  const ok = await p.evaluate((v) => { const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'kvartal')); if (!sel || ![...sel.options].some((o) => o.value === v)) return false; const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(sel, v); sel.dispatchEvent(new Event('change', { bubbles: true })); return true; }, v);
  await p.waitForTimeout(300);
  counts[v] = ok ? (await drawer())?.hint : 'not offered';
}
show('X3 hints per type', counts);
await p.evaluate((v) => { const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'kvartal')); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(sel, v); sel.dispatchEvent(new Event('change', { bubbles: true })); }, kind);
await p.waitForTimeout(300);
const downloads = [];
p.on('download', (d) => downloads.push(d));
await p.getByRole('button', { name: /İxrac et/ }).last().dblclick();
await p.waitForTimeout(1500);
show('X4 toasts / drawer open after a double click', [await toasts(p), Boolean(await drawer())]);
show('X5 downloads from one double click', downloads.length);
const dl = downloads[0];
if (dl) {
  const raw = readFileSync(await dl.path());
  const text = raw.toString('utf8');
  const lines = text.replace(/^﻿/, '').split('\r\n');
  show('X6 file', { name: dl.suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, crlf: text.includes('\r\n'), rows: lines.length - 1 });
  show('X7 header', lines[0]);
  show('X8 first rows', lines.slice(1, 5));
  if (kind === 'fw') {
    show('X9 statuses', Object.entries(lines.slice(1).reduce((m, l) => { const c = l.split('";"')[7]; m[c] = (m[c] ?? 0) + 1; return m; }, {})));
    show('X9 farms', Object.entries(lines.slice(1).reduce((m, l) => { const c = l.split('";"')[2]; m[c] = (m[c] ?? 0) + 1; return m; }, {})));
    show('X9 cancelled / fact with split / empty plan', [lines.find((l) => /"ləğv"/.test(l)), lines.find((l) => /\(.*\d.*\)/.test(l.split('";"')[6] ?? '')), lines.find((l) => l.split('";"')[5] === '')]);
    show('X9 order (first / last dates)', [lines[1]?.split('";"')[1], lines.at(-1)?.split('";"')[1]]);
  }
  if (kind === 'tabel') show('X9 kinds', Object.entries(lines.slice(1).reduce((m, l) => { const c = l.split('";"')[2] + '/' + l.split('";"')[6]; m[c] = (m[c] ?? 0) + 1; return m; }, {})));
  if (kind === 'kvartal') {
    show('X9 statuses', Object.entries(lines.slice(1).reduce((m, l) => { const c = l.split('";"')[13]; m[c] = (m[c] ?? 0) + 1; return m; }, {})));
    show('X9 archived rows', lines.filter((l) => /"arxiv"$/.test(l)));
    show('X9 lease rows', lines.filter((l) => /İcarə/.test(l)).slice(0, 4));
    show('X9 columns per row', [...new Set(lines.slice(1).map((l) => l.split('";"').length))]);
  }
}
// Reopen, then a click outside the drawer.
await btn.first().click();
await p.waitForTimeout(500);
await p.mouse.click(5, Math.round(900 / 2));
await p.waitForTimeout(400);
show('X10 outside click keeps drawer', Boolean(await drawer()));
await browser.close();
