// S3 B10a M-03 on the app (MSW mock): Materiallar «İxrac» → «Anbar balansı», hint, file. Counterpart of export-proto.mjs.
// Usage: node scripts/parity/s3-b10/export-app.mjs [width] [email] [all]   (dev server on :5173)
import { readFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const all = process.argv[4] === 'all';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.getByText('Anbarda', { exact: true }).first().waitFor();
if (all) {
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.waitForTimeout(800);
}
const btn = p.getByRole('button', { name: 'İxrac', exact: true });
show('M0 button', await btn.evaluate((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return [b.title, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.cursor]; }));
await btn.click();
const dialog = p.getByRole('dialog', { name: 'Hesabat ixracı' });
await dialog.getByText(/ sətir\. /).waitFor();
show('M1 drawer', await dialog.evaluate((d) => { const r = d.getBoundingClientRect(); const s = d.querySelector('select'); return { box: [Math.round(r.width), Math.round(r.height)], value: s.value, options: [...s.options].map((o) => o.value), text: d.innerText.split('\n').filter(Boolean) }; }));
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
show('M1b after Escape', await dialog.isVisible());
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), dialog.getByRole('button', { name: 'İxrac et' }).click()]);
await p.waitForTimeout(500);
show('M2 toast / open', [await p.getByText('CSV yükləndi — Excel-də açılır').isVisible(), await dialog.isVisible()]);
if (dl) {
  const raw = readFileSync(await dl.path());
  const lines = raw.toString('utf8').replace(/^﻿/, '').split('\r\n');
  show('M3 file', { name: dl.suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, rows: lines.length - 1 });
  show('M3 head', lines.slice(0, 3));
  show('M3 states', Object.entries(lines.slice(1).reduce((m, l) => { const s = l.split(';')[1]; m[s] = (m[s] ?? 0) + 1; return m; }, {})));
  show('M3 farms', [...new Set(lines.slice(1).map((l) => l.split(';')[2]))]);
  show('M3 samples', [lines.find((l) => l.includes('BƏLİ')), lines.find((l) => /^"(Ağac|Tənək) \(/.test(l)), lines.find((l) => l.includes('"Anbarda"')), lines.find((l) => l.includes('"Yararsız"'))]);
}
await browser.close();
