// S3 IM2 inventory draft: the Registry header «İxrac» (direct CSV download, `_regExGo`) on the prototype with the owner
// data: file name, bytes (BOM, CRLF), every line, toast, per tab (customers, suppliers, the landowners pseudo-tab), a
// deactivated party, «Bütün bağlar», a double click, a read-only role. Map: wiki/prototype/Registry Import Logic.md §4.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-im/reg-export-proto.mjs [width] [role sahib|muhasib|baxis]
// Writes (the deactivate switch) happen only in the throw-away browser context; files land in scripts/parity/s3-im/out/.
import { copyFileSync, readFileSync } from 'node:fs';
import { chromium, openFin, finFarm, toasts, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const phone = width < 820;
const EMAIL = { sahib: 'sahib@agroshefa.az', muhasib: 'test@agroshefa.az', baxis: 'qa-baxis@qa.az' };
const OUT = 'scripts/parity/s3-im/out';
const browser = await chromium.launch();
const p = await openFin(browser, width, { email: EMAIL[role], noNav: true });

async function tab(label) {
  if (phone && label !== 'Torpaq sahibləri') {
    const sel = p.locator('main select').first();
    const v = await sel.evaluate((s, l) => [...s.options].find((o) => o.text === l)?.value, label);
    if (v) { await sel.selectOption(v); await p.waitForTimeout(600); return; }
  }
  if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  const item = p.locator('aside div', { hasText: new RegExp(`^${label}$`) }).last();
  if (!(await item.isVisible().catch(() => false))) { await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(500); }
  await item.dispatchEvent('click'); await p.waitForTimeout(700);
  if (phone) { await p.mouse.click(380, 600).catch(() => {}); await p.waitForTimeout(400); }
}
async function goReg() {
  if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(800);
  if (phone) { await p.mouse.click(380, 600).catch(() => {}); await p.waitForTimeout(400); }
}
async function exportOnce(tag, dbl = false) {
  const files = [];
  p.on('download', (d) => files.push(d));
  const btn = p.locator('main button', { hasText: /^İxrac$/ }).first();
  const r = await btn.evaluate((b) => { const x = b.getBoundingClientRect(); return `${Math.round(x.x)},${Math.round(x.y)} ${Math.round(x.width)}x${Math.round(x.height)}`; });
  if (dbl) await btn.dblclick(); else await btn.click();
  await p.waitForTimeout(1200);
  p.removeAllListeners('download');
  const out = { box: r, downloads: files.length, toast: await toasts(p) };
  if (files[0]) {
    const path = await files[0].path(); const buf = readFileSync(path);
    copyFileSync(path, `${OUT}/reg-export-${tag.split(" ")[0]}-${width}-${role}.csv`);
    const text = buf.toString('utf8');
    Object.assign(out, { file: files[0].suggestedFilename(), bytes: buf.length, bom: buf.subarray(0, 3).toString('hex'), crlf: text.includes('\r\n'), endsWithNewline: /\r?\n$/.test(text), lines: text.replace(/^﻿/, '').split('\r\n') });
  }
  show(tag, out);
}

try {
  await finFarm(p, 'Quba Bağı').catch(() => show('farm', 'could not pick Quba Bağı'));
  await goReg();
  await tab('Müştərilər');
  await exportOnce('E1 customers');
  await tab('Təchizatçılar');
  await exportOnce('E2 suppliers');
  await tab('Torpaq sahibləri');
  await exportOnce('E3 landowners pseudo-tab');
  await tab('Müştərilər');
  if (role === 'sahib' && !phone) {
    const sw = p.locator('main table tbody tr').first().locator('button[title^="Aktiv"]').first();
    if (await sw.count()) { await sw.click(); await p.waitForTimeout(500); show('E4a deactivated first row', await toasts(p)); }
    await exportOnce('E4 customers with one deactivated');
    await exportOnce('E5 double click', true);
  }
  await finFarm(p, 'Bütün bağlar').catch(() => show('farm', 'could not pick Bütün bağlar'));
  await tab('Müştərilər');
  await exportOnce('E6 all farms customers');
  await tab('Təchizatçılar');
  await exportOnce('E7 all farms suppliers');
} catch (e) {
  console.log('ERR', e.message.slice(0, 600));
}
await browser.close();
