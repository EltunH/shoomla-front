// Slice CF1b: one read-only pass on the real backend app (5180): the variant G frame (product deactivate, 400), the
// salary start ask (variant D) and the registry delete (variant A, `grows`): Escape closes them (owner Q710 a) and focus
// goes back to the opener (CF1-B7). ONE login, in-app navigation only (a reload ends the session, BR-02). No confirm
// button is clicked: runConfirm presses Tab, Escape, then (if still open) an outside click and the cancel.
// Usage: node scripts/parity/cf/cf1b-real.mjs [width] > scripts/parity/cf/out/cf1b-real-<width>.txt
import { chromium } from '@playwright/test';
import { show, wait, step, runConfirm, buttons } from './cf-lib.mjs';

const APP = 'http://localhost:5180';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const bad = [];
page.on('response', (r) => {
  const u = new URL(r.url());
  if (u.pathname.startsWith('/v1/') && r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  if (u.pathname.startsWith('/v1/') && r.request().method() !== 'GET' && !u.pathname.startsWith('/v1/auth'))
    bad.push(`WRITE ${r.request().method()} ${u.pathname}`);
});
const btn = (re) => page.locator('button:visible').filter({ hasText: re });
const dialog = () => page.locator('[role="dialog"]').last();
const go = async (href) => {
  await page.locator(`a[href="${href}"]`).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
};

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
await step('nav registry', async () => {
  await page.getByRole('link', { name: /Reyestr/ }).first().click();
  await wait(page, 1000);
});
await step('DEACT (G)', async () => {
  await go('/registry/products');
  const on = page.locator('main [role="switch"][aria-checked="true"]:visible');
  if ((await on.count()) === 0) return show('DEACT', `no active switch; ${JSON.stringify(await buttons(page))}`);
  await on.first().click();
  await dialog().waitFor({ timeout: 5000 });
  await runConfirm(page, 'DEACT real');
});
await step('SAL (D)', async () => {
  await go('/registry/config');
  const month = page.locator('main input[type="month"]');
  if ((await month.count()) === 0) return show('SAL', 'no month input (salary start already set)');
  await month.first().fill('2026-08');
  await wait(page, 300);
  await btn(/^Təsdiqlə/).first().click();
  await dialog().waitFor({ timeout: 5000 });
  await runConfirm(page, 'SAL real');
});
await step('PARTY (A)', async () => {
  await go('/registry/customers');
  const rows = page.locator('main tbody tr, main [role="row"]');
  if ((await rows.count()) === 0) return show('PARTY', 'no customer row');
  await rows.first().click();
  await wait(page, 800);
  const del = btn(/^Sil$/);
  if ((await del.count()) === 0) return show('PARTY', `no «Sil»; ${JSON.stringify(await buttons(page))}`);
  await del.last().click();
  await dialog().waitFor({ timeout: 5000 });
  await runConfirm(page, 'PARTY real');
});
show('requests >= 400 / writes', bad);
await browser.close();
