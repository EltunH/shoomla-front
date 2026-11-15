// Group gate B19 + B20: every row of a downloaded export file (fw / kvartal / tabel) from the screen's «İxrac».
// Usage: node scripts/parity/gate-fieldwork-b19-b20/fw-rows.mjs <email> <path> [type] [grep]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [email, path, type, grep] = process.argv.slice(2);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const p = await context.newPage();
await p.goto('http://localhost:5173' + path);
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1500);
await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
await p.waitForTimeout(900);
const d = p.getByRole('dialog', { name: 'Hesabat ixracı' });
if (type) { await d.locator('select').selectOption(type); await p.waitForTimeout(800); }
const [dl] = await Promise.all([p.waitForEvent('download'), d.getByRole('button', { name: 'İxrac et' }).click()]);
const lines = readFileSync(await dl.path(), 'utf8').replace(/^﻿/, '').split('\r\n');
for (const l of lines) if (!grep || new RegExp(grep).test(l)) console.log(l);
await browser.close();
