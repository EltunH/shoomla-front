// S3 IM2 own live run on the app: the Registry header «İxrac» (direct CSV download), the same E1 .. E7 sequence as
// reg-export-proto.mjs (Quba customers, suppliers, landowners, one switched off, a double click, «Bütün bağlar»
// customers / suppliers) with the same «box / downloads / toast / file / bytes / bom / crlf / lines» fields, so the
// outputs compare line by line with out/reg-export-proto-{width}-{role}.txt. App extras: E8 «Bütün bağlar» landowners,
// the button style and title (S), the requests per click. Expected differences (owner answers, docs/questions/import-im.md):
// a landowner file on «Torpaq sahibləri» (Q165 b), a leading «'» on «+» phones (AN-195, Q169 a), «import · …» Mənbə for
// imported parties (Q170 b), one file and one toast on a double click (owner rule «request buttons busy»), the success
// toast for read-only roles (an export is a read), seed rows instead of the owner data.
// Usage: node scripts/parity/s3-im/im2-app.mjs [width] [email]   (app on http://localhost:5173, MSW mock)
// Files land in scripts/parity/s3-im/out/im2-app-E{n}-{width}-{user}.csv.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const user = email.split('@')[0];
const OUT = 'scripts/parity/s3-im/out';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
// Written after the run: a new file in the repo while the page runs can reload it and reset the in-page mock db.
const files = new Map();
const browser = await chromium.launch();
const p = await openApp(browser, '/registry/customers', width, 900, email);
await p.locator('main h1').first().waitFor();

const toasts = () =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-sonner-toast], [role="status"], [role="alert"]')]
      .map((e) => e.innerText.trim())
      .filter(Boolean),
  );
const exportButton = () => p.locator('main button', { hasText: /^İxrac$/ }).first();
async function tab(segment) {
  await p.goto(`http://localhost:5173/registry/${segment}`);
  await p.locator('main h1').first().waitFor();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(400);
}
async function farmSwitch(name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(900);
}
async function exportOnce(tag, dbl = false) {
  const downloads = [];
  const requests = [];
  const onDownload = (d) => downloads.push(d);
  const onRequest = (r) => r.url().includes('/v1/parties/export') && requests.push(r.url());
  p.on('download', onDownload);
  p.on('request', onRequest);
  const btn = exportButton();
  const box = await btn.evaluate((b) => {
    const x = b.getBoundingClientRect();
    return `${Math.round(x.x)},${Math.round(x.y)} ${Math.round(x.width)}x${Math.round(x.height)}`;
  });
  if (dbl) await btn.dblclick();
  else await btn.click();
  await p.waitForTimeout(1500);
  p.off('download', onDownload);
  p.off('request', onRequest);
  const out = { box, downloads: downloads.length, requests: requests.length, toast: await toasts() };
  if (downloads[0]) {
    const path = await downloads[0].path();
    const buf = readFileSync(path);
    files.set(`${OUT}/im2-app-${tag.split(' ')[0]}-${width}-${user}.csv`, buf);
    const text = buf.toString('utf8');
    Object.assign(out, {
      file: downloads[0].suggestedFilename(),
      bytes: buf.length,
      bom: buf.subarray(0, 3).toString('hex'),
      crlf: text.includes('\r\n'),
      endsWithNewline: /\r?\n$/.test(text),
      lines: text.replace(/^﻿/, '').split('\r\n'),
    });
  }
  show(tag, out);
  // Let the toasts close before the next export reads them.
  await p.waitForTimeout(4500);
}

try {
  show(
    'S style',
    await exportButton().evaluate((b) => {
      const c = getComputedStyle(b);
      return {
        title: b.title,
        disabled: b.disabled,
        bg: c.backgroundColor,
        color: c.color,
        font: `${c.fontSize}/${c.fontWeight}`,
        border: `${c.borderTopWidth} ${c.borderTopColor}`,
        radius: c.borderTopLeftRadius,
        padding: c.padding,
        gap: c.gap,
        icon: b.querySelector('svg')?.getAttribute('class'),
      };
    }),
  );
  await exportOnce('E1 customers');
  await tab('suppliers');
  await exportOnce('E2 suppliers');
  await tab('landowners');
  await exportOnce('E3 landowners');
  await tab('customers');
  if (email === 'sahib@shoomla.az' && width >= 820) {
    await p.locator('main table tbody tr').first().getByRole('switch').first().click();
    await p.waitForTimeout(500);
    const dialog = p.getByRole('alertdialog').or(p.getByRole('dialog'));
    if (await dialog.count()) {
      await dialog.first().getByRole('button').last().click();
      await p.waitForTimeout(800);
    }
    show('E4a deactivated first row', await toasts());
    await p.waitForTimeout(4000);
    await exportOnce('E4 customers with one deactivated');
    await exportOnce('E5 double click', true);
    // B-5 (app extra, owner Q170 b): two parties imported, then the file names them «import · Quba Bağı».
    await p.locator('main button', { hasText: /^İmport$/ }).first().click();
    const box = p.getByRole('dialog').getByRole('textbox');
    await box.fill('Ad;Növ;Telefon;Ünvan\nİmport Alıcı Bir;Fiziki;+994 50 111 22 33;Quba\nİmport Alıcı İki;;;');
    const save = p.getByRole('dialog').getByRole('button', { name: /^Yaz — 2 qeyd$/ });
    await save.waitFor();
    await save.click();
    await p.waitForTimeout(1200);
    show('E9a import', await toasts());
    await p.waitForTimeout(4000);
    await exportOnce('E9 customers after an import');
  }
  const switcher = p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ });
  if (email === 'sahib@shoomla.az' && (await switcher.count())) {
    await farmSwitch('Bütün bağlar');
    await tab('customers');
    await exportOnce('E6 all farms customers');
    await tab('suppliers');
    await exportOnce('E7 all farms suppliers');
    await tab('landowners');
    await exportOnce('E8 all farms landowners');
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 600));
}
await browser.close();
for (const [path, buf] of files) writeFileSync(path, buf);
