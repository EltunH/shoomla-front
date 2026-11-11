// S3 B10a gate round 2 (I-20): every type of the drawer opened from Materiallar, picked one by one, both sides. Per type:
// hint / not-built callout, «İxrac et» state, file name + columns + rows after a click, toasts.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b10/gate-r2-types.mjs [proto|app] [role] [width]
//   role = a LOGINS key of ../fin-a/lib.mjs (prototype) / the demo login name (app, @shoomla.az).
import { readFileSync } from 'node:fs';
import { chromium, openFin, show, toasts, LOGINS, finFarm } from '../fin-a/lib.mjs';
import { openApp } from '../proto.mjs';

const side = process.argv[2] ?? 'app';
const role = process.argv[3] ?? 'operator';
const width = Number(process.argv[4] ?? 1280);
const browser = await chromium.launch();
let p;
if (side === 'proto') {
  p = await openFin(browser, width, { email: LOGINS[role], noNav: true });
  await finFarm(p, 'Quba Bağı');
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).click();
} else {
  p = await openApp(browser, '/materials', width, 900, `${role}@shoomla.az`);
}
await p.waitForTimeout(1200);
const downloads = [];
p.on('download', (d) => downloads.push(d));
const openDrawer = async () => {
  await p.locator('button', { hasText: /^İxrac$/ }).first().click();
  await p.waitForTimeout(700);
};
const select = () => p.locator('select').filter({ has: p.locator('option[value="anbar"]') }).last();
const read = () =>
  p.evaluate(() => {
    const texts = [...document.querySelectorAll('div, p')].filter((x) => x.offsetParent).map((x) => x.innerText.trim());
    const hint = texts.filter((t) => /sətir\. «İxrac et» faylı yükləyir\.$|hələ qurulmayıb|AN-\d+|Xəta|icazə/.test(t) && t.length < 260).at(-1);
    const go = [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.innerText.trim() === 'İxrac et').at(-1);
    return { hint: hint ?? null, go: go ? (go.disabled ? 'disabled' : 'enabled') : null };
  });
await openDrawer();
const types = await select().evaluate((s) => [...s.options].map((o) => o.value));
show(`${side} ${role} T0 types`, types);
for (const type of types) {
  if (!(await select().count())) await openDrawer();
  await select().selectOption(type);
  await p.waitForTimeout(900);
  const before = downloads.length;
  const state = await read();
  if (state.go === 'enabled') {
    await p.getByRole('button', { name: /İxrac et/ }).last().click();
    await p.waitForTimeout(1300);
  }
  const d = downloads[before];
  const lines = d ? readFileSync(await d.path()).toString('utf8').replace(/^﻿/, '').split('\r\n') : [];
  show(`${side} ${role} T ${type}`, { ...state, file: d?.suggestedFilename() ?? null, cols: lines[0]?.split(';').length ?? null, money: lines[0] ? /₼/.test(lines[0]) : null, rows: d ? lines.length - 1 : null, toasts: await toasts(p).catch(() => []) });
}
await browser.close();
