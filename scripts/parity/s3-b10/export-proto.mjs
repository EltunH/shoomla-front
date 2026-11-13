// S3 B10a M-03 on the prototype (owner data): Materiallar «İxrac» opens the export drawer on «Anbar balansı» — title,
// type options per role, hint with the row count, the downloaded file (name, BOM, header, first rows, orphan column),
// toast, drawer closed. Map: wiki/prototype/Materials Stock Logic.md §3, §12.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b10/export-proto.mjs [width] [role] [farm]
import { readFileSync } from 'node:fs';
import { chromium, openFin, show, toasts, LOGINS, finFarm } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const farm = process.argv[4] ?? 'Quba Bağı';
const browser = await chromium.launch();
const p = await openFin(browser, width, { email: LOGINS[role], noNav: true });
await finFarm(p, farm);
if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
await p.locator('.agri-nav', { hasText: 'Materiallar' }).click();
await p.waitForTimeout(900);

const btn = p.locator('button', { hasText: /^İxrac$/ });
show('M0 button', await btn.evaluateAll((a) => a.filter((b) => b.offsetParent).map((b) => [b.title, Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)])));
await btn.first().click();
await p.waitForTimeout(600);
const drawer = () =>
  p.evaluate(() => {
    const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'anbar'));
    if (!sel) return null;
    const hint = [...document.querySelectorAll('div')].filter((x) => x.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1);
    return { value: sel.value, options: [...sel.options].map((o) => o.value), hint: hint?.innerText.trim() };
  });
show('M1 drawer', await drawer());
const [dl] = await Promise.all([
  p.waitForEvent('download', { timeout: 5000 }).catch(() => null),
  p.getByRole('button', { name: /İxrac et/ }).last().click(),
]);
await p.waitForTimeout(400);
show('M2 toasts / open', [await toasts(p), Boolean(await drawer())]);
if (dl) {
  const raw = readFileSync(await dl.path());
  const lines = raw.toString('utf8').replace(/^﻿/, '').split('\r\n');
  show('M3 file', { name: dl.suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, rows: lines.length - 1 });
  show('M3 head', lines.slice(0, 4));
  show('M3 states', Object.entries(lines.slice(1).reduce((m, l) => { const s = l.split(';')[1]; m[s] = (m[s] ?? 0) + 1; return m; }, {})));
  show('M3 trees', lines.filter((l) => /^"(Ağac|Tənək) \(/.test(l)).slice(0, 2));
  show('M3 zero / decimal / unpriced', [lines.find((l) => /;"0";/.test(l)), lines.find((l) => /;"\d+,\d+";/.test(l)), lines.find((l) => /^"[^"]*";"Anbarda"/.test(l) && /;"";"[^"]*"$/.test(l) && l.split(';').length === 8)]);
}
await browser.close();
