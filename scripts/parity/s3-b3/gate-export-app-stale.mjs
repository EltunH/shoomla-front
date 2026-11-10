// S3 B3 part 2 gate round 1 (app): the export hint after a Ziyan change made while the preview is cached (staleTime
// 30 s, exports keys outside financeKeys), and the file format of a decimal and a >= 1000 quantity (new «Digər» rows).
// Usage: node scripts/parity/s3-b3/gate-export-app-stale.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();
const p = await (await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true })).newPage();
await p.goto('http://localhost:5173/finance?tab=write-offs');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
const drawer = () => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const csv = () => p.getByTitle('Ziyan jurnalını CSV kimi yüklə — filtrə tabedir');
const hint = () => drawer().locator('p').filter({ hasText: /sətir\./ }).innerText().catch(() => null);
const rows = () => p.evaluate(() => document.querySelectorAll('section button.absolute').length);
await csv().click();
await p.waitForTimeout(800);
show('S0 hint before', await hint());
await drawer().getByRole('button', { name: 'Ləğv et' }).click();
async function add(q, unit, value) {
  await p.getByRole('button', { name: 'Yeni qeyd' }).click();
  await p.waitForTimeout(500);
  const d = p.getByRole('dialog', { name: 'Ziyan qeydi' });
  await d.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('OTHER');
  await d.getByRole('textbox', { name: /Nə zərər gördü/ }).fill(`Gate ${q} ${unit}`);
  await d.getByRole('textbox', { name: /^Miqdar/ }).fill(q);
  await d.getByRole('textbox', { name: /^Vahid/ }).fill(unit);
  if (value) await d.getByRole('textbox', { name: /^Dəyər/ }).fill(value);
  await d.getByRole('button', { name: 'Qeyd et' }).click();
  await p.waitForTimeout(1200);
  show(`S1 added ${q} ${unit}: dialog open`, await d.count());
}
await add('0,5', 'litr', '47,5');
await add('1500', 'ədəd', '');
show('S2 journal rows now', await rows());
await csv().click();
await p.waitForTimeout(150);
show('S3 hint at 150 ms after reopen', await hint());
await p.waitForTimeout(1500);
show('S3 hint at 1.65 s', await hint());
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 6000 }).catch(() => null), drawer().getByRole('button', { name: 'İxrac et' }).click()]);
if (dl) {
  const text = readFileSync(await dl.path()).toString('utf8').replace(/^﻿/, '');
  const lines = text.split('\r\n');
  show('S4 file rows / gate rows', [lines.length - 1, lines.filter((l) => /Gate/.test(l)).map((l) => JSON.stringify(l))]);
}
show('S5 journal quantity cells of gate rows', await p.evaluate(() => [...document.querySelectorAll('section button.absolute')].map((b) => b.parentElement.innerText.replace(/\n/g, ' | ')).filter((t) => /Gate/.test(t))));
await browser.close();
