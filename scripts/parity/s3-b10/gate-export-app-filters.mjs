// S3 B10a gate round 1, app: the «Anbar balansı» hint and file ignore the screen's category card, state card and search
// (P:7521, P:14266). Sahib, Quba Bağı, 1280.
// Usage: node scripts/parity/s3-b10/gate-export-app-filters.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const p = await context.newPage();
await p.goto('http://localhost:5173/materials');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
await p.getByRole('button', { name: /^Gübrə-dərman/ }).first().click();
await p.waitForTimeout(400);
await p.getByRole('button', { name: /^Anbarda\n/ }).first().click().catch(() => p.getByRole('button', { name: /Anbarda/ }).first().click());
await p.waitForTimeout(400);
const search = p.getByPlaceholder(/axtar/);
await search.fill('topaz');
await search.press('Enter');
await p.waitForTimeout(600);
show('F0 screen after filters', await p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter((t) => /qeyd|Topaz|Anbarda|Sahədə|Yararsız|Gübrə/.test(t)).slice(0, 14)));
show('F0 search value / pressed buttons', [await search.inputValue(), await p.locator('[aria-pressed="true"]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' ')))]);
await p.getByRole('button', { name: 'İxrac', exact: true }).click();
const dialog = p.getByRole('dialog', { name: 'Hesabat ixracı' });
await dialog.getByText(/ sətir\. /).waitFor();
show('F1 hint', await dialog.locator('p').filter({ hasText: /sətir\./ }).innerText());
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), dialog.getByRole('button', { name: 'İxrac et' }).click()]);
if (dl) show('F2 file rows', readFileSync(await dl.path()).toString('utf8').split('\r\n').length - 1);
await browser.close();
