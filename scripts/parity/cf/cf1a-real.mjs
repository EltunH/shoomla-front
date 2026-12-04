// Slice CF1a: one read-only pass on the real backend app (5180): the lake delete confirm (variant E) or, without a
// lake, the plan delete (variant D). ONE login, in-app navigation only (a reload ends the session, BR-02). The confirm is
// measured and cancelled; no confirm button is clicked.
// Usage: timeout 300 node scripts/parity/cf/cf1a-real.mjs [width] > scripts/parity/cf/out/cf1a-real-<width>.txt
import { chromium } from '@playwright/test';
import { show, wait, step, measure, buttons } from './cf-lib.mjs';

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
const cancel = async (re) => {
  await page.locator('[role="dialog"] button').filter({ hasText: re }).first().click();
  await wait(page, 500);
  show('closed', (await page.locator('[role="dialog"]').count()) === 0);
};

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
await step('nav irrigation', async () => {
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: /Suvarma/ }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
});
let done = false;
await step('lake delete', async () => {
  await page.getByRole('tab', { name: /Göllər/ }).or(btn(/^Göllər/)).first().click();
  await wait(page, 1000);
  const edit = btn(/^Redaktə$/);
  if ((await edit.count()) === 0) return show('lake', 'no lake on the real backend');
  await edit.first().click();
  await wait(page, 800);
  await btn(/^Sil \/ Arxiv$|^Sil$/).last().click();
  await page.locator('[role="dialog"]').last().waitFor({ timeout: 5000 });
  await wait(page, 500);
  show('LAKE real frame', await measure(page));
  await cancel(/^İmtina$/);
  done = true;
});
// No lake: the salary start ask (variant D) of Registry → settings, opened and cancelled («Geri»).
if (!done)
  await step('salary start', async () => {
    await page.getByRole('link', { name: /Reyestr/ }).first().click();
    await wait(page, 800);
    await page.locator('a[href="/registry/config"]').first().click();
    await page.waitForLoadState('networkidle');
    await wait(page, 800);
    const month = page.locator('main input[type="month"]');
    if ((await month.count()) === 0) return show('salary', `no month input; ${JSON.stringify(await buttons(page))}`);
    await month.first().fill('2026-08');
    await wait(page, 300);
    await btn(/^Təsdiqlə/).first().click();
    await page.locator('[role="dialog"]').last().waitFor({ timeout: 5000 });
    await wait(page, 500);
    show('SAL real frame', await measure(page));
    await cancel(/^Geri$/);
  });
show('requests >= 400 / writes', bad);
await browser.close();
