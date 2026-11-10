// S3 B3 F2-10 on the prototype (owner data): Ziyan «CSV» opens the export drawer on «Ziyan jurnalı (filtrə tabe)» —
// drawer frame, type options per role, hint with the row count (chip / search applied), note, buttons, Escape, and the
// downloaded file (name, BOM, separator, header, rows), toast.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b3/export-proto.mjs [width] [role]
import { readFileSync } from 'node:fs';
import { chromium, openFin, show, toasts, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const browser = await chromium.launch();
const p = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı', email: LOGINS[role] });

const drawer = () =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const sel = [...document.querySelectorAll('select')].find((s) => vis(s) && [...s.options].some((o) => o.value === 'ziyan'));
    if (!sel) return null;
    let d = sel;
    while (d && getComputedStyle(d).position !== 'fixed') d = d.parentElement;
    const panel = d ? [...d.querySelectorAll('div')].find((x) => /Hesabat ixracı/.test(x.innerText) && x.getBoundingClientRect().width < innerWidth) ?? d : null;
    const r = (panel ?? sel).getBoundingClientRect();
    const hint = [...document.querySelectorAll('div')].filter((x) => vis(x) && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1);
    const hc = hint && getComputedStyle(hint);
    return {
      box: [Math.round(r.width), Math.round(r.height)],
      value: sel.value,
      options: [...sel.options].map((o) => `${o.value}=${o.text}`),
      hint: hint?.innerText.trim(),
      hintStyle: hc && `${hc.fontSize} ${hc.color} bg ${hc.backgroundColor} border ${hc.borderTopColor} r ${hc.borderRadius} pad ${hc.padding}`,
      text: (d ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14),
      buttons: [...(d ?? document.body).querySelectorAll('button')].filter(vis).map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim() || b.title} ${c.backgroundColor} ${c.color} ${Math.round(b.getBoundingClientRect().height)}`;
      }),
    };
  });

const csvBtn = p.locator('button[title^="Ziyan jurnalını CSV"]');
show('X0 csv button', await csvBtn.count());
await csvBtn.first().click();
await p.waitForTimeout(600);
show('X1 drawer', await drawer());
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
show('X2 after Escape open', Boolean(await drawer()));
// Download.
const [dl] = await Promise.all([
  p.waitForEvent('download', { timeout: 5000 }).catch(() => null),
  p.getByRole('button', { name: /İxrac et/ }).last().click(),
]);
await p.waitForTimeout(400);
show('X3 toasts / open', [await toasts(p), Boolean(await drawer())]);
if (dl) {
  const path = await dl.path();
  const raw = readFileSync(path);
  const text = raw.toString('utf8');
  show('X4 file', { name: dl.suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, lines: text.split('\r\n').length, crlf: text.includes('\r\n') });
  show('X4 head', text.replace(/^﻿/, '').split('\r\n').slice(0, 5));
}
// Filter-bound: a chip and a search, then reopen.
await p.getByRole('button', { name: /^Material · / }).first().click().catch(() => {});
await p.waitForTimeout(300);
await csvBtn.first().click();
await p.waitForTimeout(500);
show('X5 hint with chip Material', (await drawer())?.hint);
await browser.close();
