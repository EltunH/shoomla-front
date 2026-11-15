// S3 B20a own live run, app side (dev server 5173 + MSW): «Sahə işləri» header «İxrac» → `fw` «Sahə işləri jurnalı».
// The same checks as export-proto.mjs (X0 .. X10): header boxes and title, drawer (preset, types, hint, box), Escape,
// double click on «İxrac et» (requests and downloads counted, toast, drawer closed), the file (name, BOM, CRLF, header,
// rows, statuses, farms, order), outside click; plus a journal search set before the export and the attendance tab.
// Usage: node scripts/parity/s3-b19/export-app-fw.mjs [width] [email] [one|all] [filter: journal search text]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const scope = process.argv[4] ?? 'one';
const filter = process.argv[5] ?? '';
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
await context.addInitScript(() => {
  window.__hits = [];
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.includes('/exports')) window.__hits.push(url.replace(/^.*\/v1/, ''));
    return original(input, init);
  };
});
const p = await context.newPage();
await p.goto('http://localhost:5173/field-work');
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
if (scope === 'all') {
  const sw = p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı/ }).first();
  await sw.click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.waitForTimeout(1200);
}
if (filter) {
  await p.getByLabel('axtar: sənəd №, iş, kvartal, briqada…').fill(filter).catch(async () => {
    await p.getByRole('searchbox').first().fill(filter);
  });
  await p.waitForTimeout(600);
  show('journal count with filter', await p.getByText(/\d+ \/ \d+ qeyd/).first().innerText().catch(() => '?'));
}
const hits = () => p.evaluate(() => window.__hits.splice(0));
const drawer = () => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const toasts = () => p.locator('[data-toast]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' ').trim())).catch(() => []);
const btn = p.getByRole('button', { name: 'İxrac', exact: true });
show('X0 header buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Yeni iş qeydi)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} title=${b.title}${b.disabled ? ' disabled' : ''}`; })));
const box = () => drawer().evaluate((d) => { const r = d.getBoundingClientRect(); const s = d.querySelector('select'); const hint = [...d.querySelectorAll('p')].find((x) => / sətir\. /.test(x.innerText)); return { value: s.value, options: [...s.options].map((o) => `${o.value}=${o.text}`), hint: hint?.innerText.trim(), box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` }; }).catch(() => null);
await btn.click();
await drawer().getByText(/ sətir\. /).waitFor({ timeout: 5000 }).catch(() => {});
// After the slide-in (the box is measured at rest).
await p.waitForTimeout(700);
show('X1 drawer', await box());
show('X1 requests', await hits());
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
show('X2 Escape keeps drawer', await drawer().count() > 0);
const downloads = [];
p.on('download', (d) => downloads.push(d));
await drawer().getByRole('button', { name: 'İxrac et' }).dblclick();
await p.waitForTimeout(1500);
show('X4 toasts / drawer open after a double click', [await toasts(), await drawer().count() > 0]);
show('X5 downloads from one double click / file requests', [downloads.length, await hits()]);
const dl = downloads[0];
if (dl) {
  const raw = readFileSync(await dl.path());
  const text = raw.toString('utf8');
  const lines = text.replace(/^﻿/, '').split('\r\n');
  show('X6 file', { name: dl.suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, crlf: text.includes('\r\n'), rows: lines.length - 1 });
  show('X7 header', lines[0]);
  show('X8 first rows', lines.slice(1, 5));
  show('X9 statuses', Object.entries(lines.slice(1).reduce((m, l) => { const c = l.split('";"')[7]; m[c] = (m[c] ?? 0) + 1; return m; }, {})));
  show('X9 farms', Object.entries(lines.slice(1).reduce((m, l) => { const c = l.split('";"')[2]; m[c] = (m[c] ?? 0) + 1; return m; }, {})));
  show('X9 cancelled / fact with split / pending', [lines.find((l) => /"ləğv"/.test(l)), lines.find((l) => /\(.*\d.*\)/.test(l.split('";"')[6] ?? '')), lines.find((l) => /"gözləyir"/.test(l))]);
  show('X9 order (first / last dates)', [lines[1]?.split('";"')[1], lines.at(-1)?.split('";"')[1]]);
  show('X9 columns per row', [...new Set(lines.map((l) => l.split('";"').length))]);
  show('X9 kvartal texts', [...new Set(lines.slice(1).map((l) => l.split('";"')[3]))]);
}
// Reopen, then a click outside the drawer (app: closes, OQ-18).
await btn.click();
await p.waitForTimeout(500);
await p.mouse.click(5, 450);
await p.waitForTimeout(400);
show('X10 outside click keeps drawer', await drawer().count() > 0);
if (await drawer().count()) await drawer().getByRole('button', { name: 'Ləğv et' }).click();
// B-18: the attendance tab presets `tabel`.
await p.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).click();
await p.waitForTimeout(800);
await btn.click();
await p.waitForTimeout(600);
show('X11 attendance tab drawer', await drawer().evaluate((d) => ({ value: d.querySelector('select').value, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6) })).catch(() => null));
await browser.close();
