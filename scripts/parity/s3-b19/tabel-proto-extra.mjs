// S3 B20b inventory draft: the tabel export rows for states the owner data lacks (`out/data-scan.txt`: no pending
// attendance record, no empty-day record). Adds to this page's localStorage only (never the owner file), month 2026-09
// of Quba Bağı (f1): a pending record with two staff names, a day-wage line (gender, count 2.5) and a note with «;» and
// a double quote; an empty-day record; a day-wage line with an empty count. Then exports `tabel` for 2026-09.
// Map: wiki/prototype/Field Work Attendance Logic.md §7.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/tabel-proto-extra.mjs
import { readFileSync } from 'node:fs';
import { chromium, openFin, show, toasts, finFarm } from '../fin-a/lib.mjs';

function mutate(u) {
  u.userAttendance = [
    { id: 'zzatt1', date: '2026-09-05', farm: 'f1', staff: ['Syn Ali', 'Syn Vəli'], gm: [{ cat: 'Syn briqada', gender: 'Qadın', count: 2.5 }], note: 'a;"b"', who: 'Syn Yazan', when: '05.09.2026 08:00', pending: true },
    { id: 'zzatt2', date: '2026-09-06', farm: 'f1', staff: [], gm: [], note: 'boş gün', who: 'Syn Yazan', when: '06.09.2026 08:00' },
    { id: 'zzatt3', date: '2026-09-07', farm: 'f1', staff: [], gm: [{ cat: 'Syn boş say', gender: '', count: '' }], note: '', who: 'Syn Yazan', when: '07.09.2026 08:00' },
    ...(u.userAttendance || []),
  ];
}
const browser = await chromium.launch();
const p = await openFin(browser, 1280, { mutate, noNav: true });
await finFarm(p, 'Quba Bağı');
await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).click();
await p.waitForTimeout(900);
await p.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).first().click();
await p.waitForTimeout(600);
await p.locator('input[type=month]').first().evaluate((el) => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  set.call(el, '2026-09'); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
});
await p.waitForTimeout(600);
await p.locator('button', { hasText: /^İxrac$/ }).first().click();
await p.waitForTimeout(600);
show('hint', await p.evaluate(() => [...document.querySelectorAll('div')].filter((x) => x.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1)?.innerText.trim()));
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.getByRole('button', { name: /İxrac et/ }).last().click()]);
await p.waitForTimeout(400);
show('toasts', await toasts(p));
if (dl) {
  const lines = readFileSync(await dl.path()).toString('utf8').replace(/^﻿/, '').split('\r\n');
  show('rows', lines.length - 1);
  show('lines', lines);
}
// The month input emptied: the sheet and the export fall back to the current month.
await p.locator('input[type=month]').first().evaluate((el) => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
});
await p.waitForTimeout(600);
show('month input after emptying', await p.locator('input[type=month]').first().inputValue());
await p.locator('button', { hasText: /^İxrac$/ }).first().click({ force: true });
await p.waitForTimeout(600);
show('hint after emptying', await p.evaluate(() => [...document.querySelectorAll('div')].filter((x) => x.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1)?.innerText.trim()));
await browser.close();
