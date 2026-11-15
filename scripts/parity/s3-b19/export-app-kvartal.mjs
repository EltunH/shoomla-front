// S3 B20c own live run, app side (dev server 5173 + MSW): «Bağlar & Torpaq» header «İxrac» → `kvartal` list file.
// The same checks as export-proto.mjs (X0 .. X10): header boxes and title, drawer (preset, option label, hint, box),
// Escape, double click on «İxrac et» (requests and downloads counted, toast, drawer closed), the file (name, BOM, CRLF,
// header, rows, statuses, farms, columns), outside click. `scope`: one (the login's first orchard), all («Bütün
// bağlar») or a farm name to pick in the header switcher; `path`: /orchards or a parcel detail like /orchards/f1k3.
// Usage: node scripts/parity/s3-b19/export-app-kvartal.mjs [width] [email] [one|all|<farm name>] [path]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const scope = process.argv[4] ?? 'one';
const path = process.argv[5] ?? '/orchards';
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
await p.goto('http://localhost:5173/orchards');
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
if (scope !== 'one') {
  const sw = p.getByRole('button', { name: /Bağı|Bağ\b|Bütün bağlar/ }).first();
  await sw.click();
  await p.getByText(scope === 'all' ? 'Bütün bağlar' : scope, { exact: true }).last().click();
  await p.waitForTimeout(1200);
}
if (path !== '/orchards') {
  await p.goto(`http://localhost:5173${path}`);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
}
show('url', new URL(p.url()).pathname);
const hits = () => p.evaluate(() => window.__hits.splice(0));
const drawer = () => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const toasts = () => p.locator('[data-toast]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' ').trim())).catch(() => []);
const btn = p.getByRole('button', { name: 'İxrac', exact: true });
show('X0 header buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Filtr.*|İxrac|.+ əlavə et)$/.test(b.innerText.trim()) && b.getBoundingClientRect().y < 260).map((b) => { const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} title=${b.title} font=${cs.fontSize}/${cs.fontWeight} pad=${cs.padding} radius=${cs.borderRadius}${b.disabled ? ' disabled' : ''}`; })));
show('X0 İxrac icon', await btn.evaluate((b) => { const s = b.querySelector('svg'); const r = s?.getBoundingClientRect(); return s ? `${s.getAttribute('class')?.match(/lucide-[a-z-]+/g)?.join(' ')} ${Math.round(r.width)}x${Math.round(r.height)}` : null; }).catch(() => null));
const box = () => drawer().evaluate((d) => { const r = d.getBoundingClientRect(); const s = d.querySelector('select'); const hint = [...d.querySelectorAll('p')].find((x) => / sətir\. /.test(x.innerText)); return { value: s.value, label: s.options[s.selectedIndex]?.text, options: [...s.options].map((o) => o.value), hint: hint?.innerText.trim(), box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` }; }).catch(() => null);
await btn.click();
await drawer().getByText(/ sətir\. /).waitFor({ timeout: 5000 }).catch(() => {});
// After the slide-in (the box is measured at rest).
await p.waitForTimeout(700);
show('X1 drawer', await box());
show('X1 requests', await hits());
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
show('X2 Escape keeps drawer', (await drawer().count()) > 0);
const downloads = [];
p.on('download', (d) => downloads.push(d));
await drawer().getByRole('button', { name: 'İxrac et' }).dblclick();
await p.waitForTimeout(1500);
show('X4 toasts / drawer open after a double click', [await toasts(), (await drawer().count()) > 0]);
show('X5 downloads from one double click / file requests', [downloads.length, await hits()]);
const dl = downloads[0];
if (dl) {
  const raw = readFileSync(await dl.path());
  const text = raw.toString('utf8');
  const lines = text.replace(/^﻿/, '').split('\r\n');
  const cells = (l) => l.slice(1, -1).split('";"');
  show('X6 file', { name: dl.suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, crlf: text.includes('\r\n'), rows: lines.length - 1 });
  show('X7 header', lines[0]);
  show('X8 first rows', lines.slice(1, 6));
  show('X9 statuses', Object.entries(lines.slice(1).reduce((m, l) => { const c = cells(l).at(-1); m[c] = (m[c] ?? 0) + 1; return m; }, {})));
  show('X9 farms', Object.entries(lines.slice(1).reduce((m, l) => { const c = cells(l)[0]; m[c] = (m[c] ?? 0) + 1; return m; }, {})));
  show('X9 archived rows', lines.filter((l) => l.endsWith('"arxiv"')));
  show('X9 lease rows', lines.slice(1).filter((l) => cells(l)[9]?.startsWith('İcarə')).slice(0, 4));
  show('X9 columns per row', [...new Set(lines.map((l) => cells(l).length))]);
  show('X9 kvartal texts', [...new Set(lines.slice(1).map((l) => cells(l)[1]))].slice(0, 8));
}
// Reopen, then a click outside the drawer.
await btn.click();
await p.waitForTimeout(500);
await p.mouse.click(5, 450);
await p.waitForTimeout(400);
show('X10 outside click keeps drawer', (await drawer().count()) > 0);
await browser.close();
