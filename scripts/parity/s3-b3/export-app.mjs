// S3 B3 F2-10 in the app (dev server 5173, MSW): the same reads as export-proto.mjs — Ziyan «CSV» → «Hesabat ixracı»,
// options, hint, note, buttons, Escape, the downloaded file and the toast. Usage: node scripts/parity/s3-b3/export-app.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();
const p = await (await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true })).newPage();
await p.goto('http://localhost:5173/finance?tab=write-offs');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1000);
const drawer = () => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const read = () =>
  drawer().evaluate((d) => {
    const r = d.getBoundingClientRect();
    const sel = d.querySelector('select');
    const hint = [...d.querySelectorAll('p')].find((x) => /sətir\./.test(x.innerText));
    const hc = hint && getComputedStyle(hint);
    return {
      box: [Math.round(r.width), Math.round(r.height)],
      value: sel?.value,
      options: [...(sel?.options ?? [])].map((o) => `${o.value}=${o.text}`),
      hint: hint?.innerText,
      hintStyle: hc && `${hc.fontSize} ${hc.color} bg ${hc.backgroundColor} border ${hc.borderTopColor} r ${hc.borderRadius} pad ${hc.padding}`,
      text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6),
      buttons: [...d.querySelectorAll('button')].map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim() || b.getAttribute('aria-label')} ${c.backgroundColor} ${c.color} ${Math.round(b.getBoundingClientRect().height)}`;
      }),
    };
  });
const csv = p.getByTitle('Ziyan jurnalını CSV kimi yüklə — filtrə tabedir');
show('X0 csv button', await csv.evaluate((b) => { const c = getComputedStyle(b); return `${c.fontSize}/${c.fontWeight} ${c.color} border ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding}`; }));
await csv.click();
await p.waitForTimeout(800);
show('X1 drawer', await read());
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
show('X2 after Escape open', await drawer().count());
const [dl] = await Promise.all([
  p.waitForEvent('download', { timeout: 5000 }).catch(() => null),
  drawer().getByRole('button', { name: 'İxrac et' }).click(),
]);
await p.waitForTimeout(500);
show('X3 toasts / open', [await p.locator('[data-toast]').allInnerTexts().catch(() => []), await drawer().count()]);
if (dl) {
  const raw = readFileSync(await dl.path());
  const text = raw.toString('utf8');
  show('X4 file', { name: dl.suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, lines: text.split('\r\n').length, crlf: text.includes('\r\n') });
  show('X4 head', text.replace(/^﻿/, '').split('\r\n').slice(0, 4));
}
await p.getByRole('button', { name: /^Material · / }).first().click();
await p.waitForTimeout(500);
await csv.click();
await p.waitForTimeout(800);
show('X5 hint with chip Material', (await read()).hint);
await drawer().getByRole('combobox').selectOption('fin');
await p.waitForTimeout(300);
show('X6 fin', (await read()).text);
await browser.close();
