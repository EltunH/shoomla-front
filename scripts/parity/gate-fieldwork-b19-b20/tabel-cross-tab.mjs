// Group gate B19 + B20 (B20b B-5): set the sheet month on «Davamiyyət tabeli», go back to «Jurnal», open «İxrac», pick
// `tabel`: the month the request carries; then a reload keeps / drops it.
// Usage: node scripts/parity/gate-fieldwork-b19-b20/tabel-cross-tab.mjs <email> <YYYY-MM>
import { chromium } from '@playwright/test';
import { openApp } from '../proto.mjs';
const [email, month] = process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, '/field-work', 1280, 900, email);
await p.evaluate(() => { window.__hits = []; const o = window.fetch.bind(window); window.fetch = (i, n) => { const u = typeof i === 'string' ? i : i.url; if (u.includes('/exports')) window.__hits.push(u.replace(/^.*\/v1/, '')); return o(i, n); }; });
await p.goto('http://localhost:5173/field-work');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1000);
await p.evaluate(() => { window.__hits = []; const o = window.fetch.bind(window); window.fetch = (i, n) => { const u = typeof i === 'string' ? i : i.url; if (u.includes('/exports')) window.__hits.push(u.replace(/^.*\/v1/, '')); return o(i, n); }; });
await p.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).first().click();
await p.waitForTimeout(800);
await p.locator('input[type="month"]').first().fill(month);
await p.waitForTimeout(800);
await p.getByRole('button', { name: 'Jurnal', exact: true }).first().click();
await p.waitForTimeout(800);
await p.getByRole('button', { name: 'İxrac', exact: true }).click();
await p.waitForTimeout(900);
const d = p.getByRole('dialog', { name: 'Hesabat ixracı' });
console.log('preset:', await d.locator('select').inputValue());
await d.locator('select').selectOption('tabel');
await p.waitForTimeout(900);
console.log('hint:', await d.locator('p').filter({ hasText: / sətir\. / }).first().innerText());
console.log('requests:', JSON.stringify(await p.evaluate(() => window.__hits)));
await browser.close();
