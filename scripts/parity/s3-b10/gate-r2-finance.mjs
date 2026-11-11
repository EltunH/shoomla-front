// S3 B10a gate round 2, app side: the export readers changed (src/mocks/handlers/exports.ts `readersOf`), so the
// Maliyyə drawer is re-checked for one role: /finance (header «İxrac», preset fin / maya) and /finance?tab=write-offs
// (preset ziyan, file downloaded), then every export type probed on the mock with the role's own bearer token
// (preview status per type). Usage: node scripts/parity/s3-b10/gate-r2-finance.mjs [email] [width]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const email = process.argv[2] ?? 'sahib@shoomla.az';
const width = Number(process.argv[3] ?? 1280);
const show = (t, v) => console.log(`${email.split('@')[0]} ${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
await context.addInitScript(() => {
  window.__gate = { auth: null, hits: [] };
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const headers = new Headers(init?.headers ?? (typeof input === 'string' ? undefined : input.headers));
    if (headers.get('Authorization')) window.__gate.auth = headers.get('Authorization');
    if (url.includes('/exports')) window.__gate.hits.push(url.replace(/^.*\/v1/, ''));
    return original(input, init);
  };
});
const p = await context.newPage();
await p.goto('http://localhost:5173/finance');
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
const drawer = () => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const hits = () => p.evaluate(() => window.__gate.hits);
const toasts = () => p.locator('[data-toast]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' ').trim())).catch(() => []);
const state = async () => {
  const d = drawer();
  return d.evaluate((el) => {
    const s = el.querySelector('select');
    const hint = [...el.querySelectorAll('p, [role="status"], [role="alert"], div')].map((x) => x.innerText?.trim()).find((t) => /sətir\.|AN-\d+|sayılır|Xəta|icazə/.test(t ?? '') && t.length < 300);
    const go = [...el.querySelectorAll('button')].find((b) => b.innerText.trim() === 'İxrac et');
    return { value: s?.value, options: s ? [...s.options].map((o) => o.value) : null, hint, go: go ? (go.disabled ? 'disabled' : 'enabled') : null };
  });
};
show('F0 url', p.url());
const onFinance = new URL(p.url()).pathname === '/finance';
const btn = p.getByRole('button', { name: 'İxrac', exact: true });
if (onFinance && (await btn.count())) {
  await btn.click();
  await p.waitForTimeout(1000);
  show('F1 /finance drawer', await state());
  await p.evaluate(() => { window.__gate.hits = []; });
  await drawer().locator('select').selectOption('fin');
  await p.waitForTimeout(800);
  show('F2 fin picked: state / export requests', [await state(), await hits()]);
  await drawer().getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  await p.goto('http://localhost:5173/finance?tab=write-offs');
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  await btn.click();
  await drawer().getByText(/ sətir\. |Xəta|icazə/).first().waitFor({ timeout: 5000 }).catch(() => {});
  show('F3 write-offs drawer', await state());
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 5000 }).catch(() => null),
    drawer().getByRole('button', { name: 'İxrac et' }).click().catch(() => null),
  ]);
  await p.waitForTimeout(500);
  const lines = dl ? readFileSync(await dl.path()).toString('utf8').replace(/^﻿/, '').split('\r\n') : [];
  show('F4 ziyan file', { name: dl?.suggestedFilename() ?? null, rows: lines.length - 1, head: lines[0] ?? null, open: await drawer().count(), toasts: await toasts() });
} else show('F1 no /finance İxrac', { onFinance, nav: await p.locator('nav a').allInnerTexts().then((a) => a.map((t) => t.trim())) });

// The mock's own answer per type for this role (the backend decides, the drawer only offers).
const probe = await p.evaluate(async () => {
  const types = ['ziyan', 'fin', 'fw', 'maya', 'mayaiz', 'audit', 'anbar', 'cilame', 'kvartal', 'tabel'];
  const out = {};
  for (const type of types) {
    const pr = await fetch(`http://localhost:3000/v1/exports/preview?type=${type}`, { headers: { Authorization: window.__gate.auth ?? '' } }).catch(() => null);
    const fl = await fetch(`http://localhost:3000/v1/exports?type=${type}`, { headers: { Authorization: window.__gate.auth ?? '' } }).catch(() => null);
    out[type] = `${pr?.status}/${fl?.status}`;
  }
  return { auth: Boolean(window.__gate.auth), out };
});
show('F5 preview/file status per type (all farms)', probe);
await browser.close();
