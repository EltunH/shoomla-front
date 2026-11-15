// Group gate B19 + B20 round 2 (G-9 re-check): from one screen's «İxrac», pick a type and press «İxrac et»; print the
// file request, the download (name, line count) or what happened instead (toast, button state, console errors).
// Usage: node scripts/parity/gate-fieldwork-b19-b20/r2-file-from.mjs <email> <path> <type> [width] [types to pick first, csv]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [email, path, type, width = '1280', pre = ''] = process.argv.slice(2);
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: Number(width), height: 900 }, acceptDownloads: true });
await context.addInitScript(() => {
  window.__hits = [];
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const response = await original(input, init);
    if (url.includes('/exports')) window.__hits.push(`${response.status} ${url.replace(/^.*\/v1/, '')}`);
    return response;
  };
});
const p = await context.newPage();
const errors = [];
p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
await p.goto('http://localhost:5173' + path);
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1500);
show('İxrac buttons', await p.getByRole('button', { name: 'İxrac', exact: true }).count());
await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
await p.waitForTimeout(1000);
const d = p.getByRole('dialog', { name: 'Hesabat ixracı' });
for (const before of pre.split(',').filter(Boolean)) {
  await d.locator('select').selectOption(before);
  await p.waitForTimeout(700);
}
await d.locator('select').selectOption(type);
await p.waitForTimeout(1200);
const button = d.getByRole('button', { name: 'İxrac et' });
show('hint', await d.locator('p').filter({ hasText: / sətir\. / }).first().innerText().catch(() => null));
show('İxrac et disabled', await button.isDisabled());
const download = p.waitForEvent('download', { timeout: 8000 }).catch(() => null);
await button.click({ timeout: 5000 }).catch((e) => show('click', String(e).slice(0, 160)));
const dl = await download;
if (dl) {
  const lines = readFileSync(await dl.path(), 'utf8').replace(/^﻿/, '').split('\r\n');
  show('file', { name: dl.suggestedFilename(), rows: lines.length - 1, head: lines[0] });
} else show('file', null);
await p.waitForTimeout(600);
show('toasts', await p.locator('[data-sonner-toast]').allInnerTexts().catch(() => []));
show('requests', await p.evaluate(() => window.__hits));
show('drawer open', await d.isVisible());
show('errors', errors);
await browser.close();
