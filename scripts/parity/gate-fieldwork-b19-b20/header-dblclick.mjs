// Group gate B19 + B20: a double click on the header «İxrac» (how many drawers, how many preview reads), then «Ləğv et»
// and × close it. Usage: node scripts/parity/gate-fieldwork-b19-b20/header-dblclick.mjs <email> <path>
import { chromium } from '@playwright/test';
import { openApp } from '../proto.mjs';
const [email, path] = process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, path, 1280, 900, email);
await p.goto('http://localhost:5173' + path);
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
await p.evaluate(() => { window.__hits = []; const o = window.fetch.bind(window); window.fetch = (i, n) => { const u = typeof i === 'string' ? i : i.url; if (u.includes('/exports')) window.__hits.push(u.replace(/^.*\/v1/, '')); return o(i, n); }; });
await p.getByRole('button', { name: 'İxrac', exact: true }).dblclick();
await p.waitForTimeout(1200);
console.log('drawers after dblclick:', await p.getByRole('dialog', { name: 'Hesabat ixracı' }).count());
console.log('preview reads:', JSON.stringify(await p.evaluate(() => window.__hits.splice(0))));
await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
await p.waitForTimeout(500);
console.log('after Ləğv et open:', await p.getByRole('dialog').count());
await p.getByRole('button', { name: 'İxrac', exact: true }).click();
await p.waitForTimeout(800);
const x = p.getByRole('dialog').getByRole('button', { name: /Bağla|close/i });
console.log('× buttons:', await x.count());
if (await x.count()) { await x.first().click(); await p.waitForTimeout(500); }
console.log('after × open:', await p.getByRole('dialog').count());
await browser.close();
