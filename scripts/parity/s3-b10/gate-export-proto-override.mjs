// S3 B10a gate round 1, prototype: does the «Anbar balansı» CSV price column follow a bulk price («Toplu qiymət ver»,
// `priceOverrides`, P:11955) the way the screen does (`matPriceOf`, P:8174)? Owner data with priceOverrides for the
// seed rows 13-17 («Ting (…)», price «—») set to 9 ₼ in this session only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b10/gate-export-proto-override.mjs
import { readFileSync } from 'node:fs';
import { chromium, openFin, show, toasts, LOGINS, finFarm } from '../fin-a/lib.mjs';

const browser = await chromium.launch();
const p = await openFin(browser, 1280, {
  email: LOGINS.sahib,
  noNav: true,
  mutate: (d) => { d.priceOverrides = { 13: 9, 14: 9, 15: 9, 16: 9, 17: 9 }; },
});
await finFarm(p, 'Quba Bağı');
await p.locator('.agri-nav', { hasText: 'Materiallar' }).click();
await p.waitForTimeout(900);
await p.getByText('Ting (alma)', { exact: true }).first().click();
await p.waitForTimeout(400);
show('O1 screen line under «Ting (alma)»', await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && /^Quba anbarı\n/.test(d.innerText) && d.innerText.split('\n').length <= 4).slice(0, 2).map((d) => d.innerText.split('\n').join(' | '))));
await p.locator('button', { hasText: /^İxrac$/ }).first().click();
await p.waitForTimeout(600);
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.getByRole('button', { name: /İxrac et/ }).last().click()]);
await p.waitForTimeout(400);
show('O2 toasts', await toasts(p));
if (dl) {
  const lines = readFileSync(await dl.path()).toString('utf8').replace(/^﻿/, '').split('\r\n');
  show('O2 CSV «Ting (…)» rows', lines.filter((l) => l.startsWith('"Ting (')));
}
await browser.close();
