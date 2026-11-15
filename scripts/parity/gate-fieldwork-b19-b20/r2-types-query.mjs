// Group gate B19 + B20 round 2 (G-9 re-check): every ExportDrawer that reads the changed query helper. From the Ziyan
// journal with a search, a category chip and a date range, then from «Sahə işləri», «Materiallar», «Bağlar»: for every
// offered type the preview request, the hint (row count) and, for fw / tabel / kvartal / ziyan, the file request and
// the file's line count. MSW memory only, nothing saved.
// Usage: node scripts/parity/gate-fieldwork-b19-b20/r2-types-query.mjs [email] [width] [search]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [email = 'sahib@shoomla.az', width = '1280', search = 'Golden'] = process.argv.slice(2);
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: Number(width), height: 900 }, acceptDownloads: true });
await context.addInitScript(() => {
  window.__hits = [];
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.includes('/exports')) window.__hits.push(url.replace(/^.*\/v1/, ''));
    return original(input, init);
  };
});
const p = await context.newPage();
const hits = () => p.evaluate(() => window.__hits.splice(0));
await p.goto('http://localhost:5173/finance?tab=write-offs');
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');

const walk = async (label, types, fileTypes) => {
  await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
  await p.waitForTimeout(1200);
  const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  const sel = drawer.locator('select');
  show(`${label} open requests`, await hits());
  show(`${label} offered`, await sel.locator('option').evaluateAll((o) => o.map((x) => x.value)));
  for (const type of types) {
    if (!(await sel.locator(`option[value="${type}"]`).count())) continue;
    await sel.selectOption(type);
    await p.waitForTimeout(900);
    const hint = await drawer.locator('p').filter({ hasText: / sətir\. / }).first().innerText().catch(() => null);
    show(`${label} ${type}`, { requests: await hits(), rows: hint?.match(/(\d+) sətir/)?.[1] ?? null });
  }
  for (const type of fileTypes) {
    if (!(await sel.locator(`option[value="${type}"]`).count())) continue;
    await sel.selectOption(type);
    await p.waitForTimeout(900);
    await hits();
    const [dl] = await Promise.all([p.waitForEvent('download'), drawer.getByRole('button', { name: 'İxrac et' }).click()]);
    const lines = readFileSync(await dl.path(), 'utf8').replace(/^﻿/, '').split('\r\n');
    show(`${label} ${type} file`, { name: dl.suggestedFilename(), lines: lines.length - 1, requests: await hits() });
    await p.waitForTimeout(600);
    await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
    await p.waitForTimeout(1000);
    await hits();
  }
  await drawer.getByRole('button', { name: 'Ləğv et' }).click().catch(() => {});
  await p.waitForTimeout(400);
};

const ALL = ['ziyan', 'fw', 'tabel', 'kvartal', 'anbar', 'cilame', 'fin', 'maya', 'kassa', 'satis'];
await p.goto('http://localhost:5173/finance?tab=write-offs');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
let filtered = [];
try {
  await p.getByLabel('axtar: obyekt, səbəb, kim…').fill(search, { timeout: 3000 });
  filtered.push('q');
} catch { show('search box', 'not reachable'); }
try {
  await p.getByRole('button', { name: /^Material · / }).click({ timeout: 3000 });
  filtered.push('category');
} catch { show('category chip', 'not reachable'); }
try {
  await p.locator('main input[type="date"]').nth(0).fill('2026-01-01', { timeout: 3000 });
  await p.locator('main input[type="date"]').nth(1).fill('2026-12-31', { timeout: 3000 });
  filtered.push('from/to');
} catch { show('date range', 'not reachable'); }
show('ziyan screen filters set', filtered);
await p.waitForTimeout(900);
await hits();
await walk('ziyan-screen', ALL, ['fw', 'tabel', 'kvartal', 'ziyan']);
for (const path of ['/field-work', '/materials', '/orchards']) {
  await p.goto('http://localhost:5173' + path);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  await hits();
  // Files from /materials and /orchards: r2-file-from.mjs (one page per file; a long chain timed out on a download).
  await walk(path, ALL, path === '/field-work' ? ['fw', 'tabel', 'kvartal'] : []);
}
show('page scroll', await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
await browser.close();
