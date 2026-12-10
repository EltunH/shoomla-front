// AGV SA-A gate round 1, third app run: dialogs while a request runs (owner Q717 a) and «+15 dəq» double click.
// A slow request is made by a fetch wrapper (window.__slow = regex source, 2.5 s delay).
// Usage: node scripts/parity/gates/agv/sa-a/r1-app-c.mjs. Out: ./out/r1-app-c.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, stepper, wait } from '../../../agv/sa/lib.mjs';

const APP = 'http://localhost:5173';
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const dialogs = (page) => page.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 70)));
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const nav = async (page, label) => { await page.locator('nav a:visible', { hasText: label }).first().click(); await wait(900); };
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const slow = (page, re) => page.evaluate((r) => { window.__slow = r; }, re);

const r = {};
const step = stepper(r);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(() => {
    const orig = window.fetch.bind(window);
    window.__slow = null;
    window.__reqs = [];
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init && init.method) || (typeof input !== 'string' && input.method) || 'GET';
      window.__reqs.push(method + ' ' + url);
      if (window.__slow && new RegExp(window.__slow).test(url)) await new Promise((res) => setTimeout(res, 2500));
      return orig(input, init);
    };
  });
  const page = await context.newPage();
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(1200);

  await step('create.escWhileBusy', async () => {
    await nav(page, 'Müştərilər');
    await btn(page, 'Yeni müştəri').click(); await wait(400);
    const d = page.locator('[role="dialog"]').last();
    await d.locator('input').nth(0).fill('Busy Bağ');
    await d.locator('input').nth(1).fill('Busy Sahib');
    await d.locator('input').nth(2).fill('busy@example.az');
    await slow(page, '/platform/organizations$');
    await d.getByRole('button', { name: 'Yarat' }).click(); await wait(300);
    await page.keyboard.press('Escape'); await wait(300);
    const duringEsc = await dialogs(page);
    await page.mouse.click(5, 895); await wait(300);
    const duringOutside = await dialogs(page);
    await wait(2600);
    await slow(page, null);
    const after = await dialogs(page);
    return { duringEsc, duringOutside, after };
  });
  await page.keyboard.press('Escape'); await wait(300);
  const yes = page.getByRole('button', { name: 'Bəli, bağla' });
  if (await yes.count()) { await yes.click(); await wait(400); }

  await step('session.start', async () => {
    await page.locator('main tbody tr', { hasText: 'Şəfa Bağları' }).first().click(); await wait(900);
    await btn(page, 'Profilə daxil ol').click(); await wait(400);
    await page.locator('[role="dialog"] textarea').fill('Busy yoxlama 12345');
    await page.locator('[role="dialog"]').getByRole('button', { name: /Sessiyanı başlat|Başlat/ }).last().click();
    await wait(1200);
    return toasts(page);
  });
  await step('extend.dblWhileSlow', async () => {
    await slow(page, '/extend');
    const n0 = await page.evaluate(() => window.__reqs.filter((u) => /extend/.test(u)).length);
    await page.locator('[role="status"] button', { hasText: '+15 dəq' }).first().dblclick();
    await wait(200);
    const endDisabled = await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).first().isDisabled();
    await wait(3000);
    await slow(page, null);
    const n1 = await page.evaluate(() => window.__reqs.filter((u) => /extend/.test(u)).length);
    return { extendRequests: n1 - n0, endDisabledWhileExtending: endDisabled, toasts: await toasts(page) };
  });
  await step('end.escWhileBusy', async () => {
    await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).first().click(); await wait(300);
    await slow(page, '/end');
    await page.locator('[role="dialog"],[role="alertdialog"]').last().getByRole('button', { name: 'Sessiyanı bitir' }).click(); await wait(300);
    await page.keyboard.press('Escape'); await wait(300);
    const duringEsc = await dialogs(page);
    const confirmDisabled = await page.locator('[role="dialog"],[role="alertdialog"]').last().getByRole('button', { name: /Sessiyanı bitir/ }).isDisabled().catch(() => 'n/a');
    await wait(2800);
    await slow(page, null);
    return { duringEsc, confirmDisabled, after: await dialogs(page), toasts: await toasts(page) };
  });
  await context.close();
} finally {
  await browser.close();
}
const f = new URL('r1-app-c.json', outDir);
writeFileSync(f, JSON.stringify(r, null, 2));
console.log(f.pathname);
