// Gate CF1 round 1: the real backend app (5180) as Owner. ONE login, in-app navigation only (a reload ends the session,
// BR-02), read only: every confirm is opened, measured, closed by Escape / outside click / its cancel; never confirmed.
// Logs every /v1 response >= 400 and every non-GET request outside /v1/auth.
// Usage: timeout 280 node scripts/parity/gates/cf/gate-real.mjs [width]
import { chromium } from '@playwright/test';
import { gate, show, wait, step, btn } from './gate-lib.mjs';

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
const go = async (href) => {
  await page.locator(`a[href="${href}"]`).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
};
const sw = (p) => p.locator('main [role="switch"][aria-checked="true"]:visible').first();
const ifAny = async (tag, loc, fn) => ((await loc.count()) ? fn() : show(tag, 'no opener on this data'));

try {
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
  await step('C13 products', async () => {
    await go('/registry/products');
    await ifAny('C13', sw(page), () => gate(page, 'C13 real', (q) => sw(q).click()));
  });
  await step('C19 customers switch', async () => {
    await go('/registry/customers');
    await ifAny('C19', sw(page), () => gate(page, 'C19 real', (q) => sw(q).click()));
  });
  await step('C16 customers delete', async () => {
    const open = async (q) => {
      await q.locator('main tbody tr button:visible').first().click();
      await wait(q, 900);
      await q.locator('[role="dialog"] button:visible').filter({ hasText: /^Sil$/ }).last().click();
    };
    await ifAny('C16', page.locator('main tbody tr button:visible'), () => gate(page, 'C16 real', open, open));
  });
  await step('C22 staff', async () => {
    await go('/registry/staff');
    await ifAny('C22', sw(page), () => gate(page, 'C22 real', (q) => sw(q).click()));
  });
  await step('C24 users', async () => {
    await go('/registry/users');
    await ifAny('C24', sw(page), () => gate(page, 'C24 real', (q) => sw(q).click()));
    await ifAny('C15', btn(page, /^Başqa bağdan köçür$/), () => gate(page, 'C15 real', (q) => btn(q, /^Başqa bağdan köçür$/).first().click()));
  });
  await step('C20 salary start', async () => {
    await go('/registry/config');
    const month = page.locator('main input[type="month"]');
    await ifAny('C20', month, async () => {
      await month.first().fill('2026-08');
      await wait(page, 300);
      await gate(page, 'C20 real', (q) => btn(q, /^Təsdiqlə/).first().click());
    });
  });
  await step('finance', async () => {
    await page.getByRole('link', { name: /Maliyyə/ }).first().click();
    await page.waitForLoadState('networkidle');
    await wait(page, 1200);
    show('finance tabs', await page.getByRole('tab').allInnerTexts());
  });
  await step('C5 lot', async () => {
    await page.getByRole('tab', { name: /Saxlama/ }).first().click();
    await wait(page, 1200);
    const rows = page.locator('main tbody tr').filter({ hasText: /LT-/ });
    await ifAny('C5', rows, async () => {
      await rows.first().click();
      await wait(page, 900);
      const close = btn(page, /^Yekunlaşdır$/);
      await ifAny('C5 close', close, () => gate(page, 'C5 real', (q) => btn(q, /^Yekunlaşdır$/).first().click()));
      await page.keyboard.press('Escape');
      await wait(page, 500);
    });
  });
  await step('C4 shipment', async () => {
    await page.getByRole('tab', { name: /Göndərmə/ }).first().click();
    await wait(page, 1200);
    const rows = page.locator('main tbody tr').filter({ hasText: /GS-/ });
    await ifAny('C4', rows, async () => {
      await rows.first().click();
      await wait(page, 900);
      await ifAny('C4 close', btn(page, /^Göndərməni sonlandır$/), () =>
        gate(page, 'C4 real', (q) => btn(q, /^Göndərməni sonlandır$/).first().click()),
      );
    });
  });
  await step('C6 ziyan', async () => {
    if (await page.locator('[role="dialog"]').count()) {
      await page.keyboard.press('Escape');
      await wait(page, 500);
    }
    await page.getByRole('tab', { name: /Ziyan/ }).first().click();
    await wait(page, 1500);
    const x = page.locator('button[aria-label$="— sil"]:visible');
    await ifAny('C6', x, () => gate(page, 'C6 real', (q) => q.locator('button[aria-label$="— sil"]:visible').first().click()));
  });
} finally {
  show('requests >= 400 / writes', bad);
  await browser.close();
}
