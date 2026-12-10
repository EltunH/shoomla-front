// AGV SA-A closeout: R2-1 (customer-panel extend / end rows «müştəri panelindən») with the platform-side rows beside
// them, and R2-3 (licences «N% dolu» whole percent). MSW mock :5173, own browser closed in finally.
// Usage: node scripts/parity/gates/agv/closeout/r2-1.mjs [1280|390]. Out: ./out/r2-1-<w>.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, stepper, wait } from '../../../agv/sa/lib.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const r = {};
const step = stepper(r);

const rows = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)),
  );
const mainText = (page) =>
  page.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) ?? null);
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const nav = async (page, label) => {
  await page.locator('nav a:visible', { hasText: label }).first().click();
  await wait(900);
};
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const dlg = (page) => page.locator('[role="dialog"],[role="alertdialog"]').last();
const bar = (page, text) => page.locator('[role="status"]', { hasText: text });

async function startSession(page, reason) {
  await nav(page, 'Müştərilər');
  await page.locator('main tbody tr', { hasText: 'Şəfa Bağları' }).first().click();
  await wait(900);
  await btn(page, 'Profilə daxil ol').click();
  await wait(400);
  await dlg(page).locator('textarea').fill(reason);
  await dlg(page).getByRole('button', { name: /Sessiyanı başlat|Daxil ol|Başlat/ }).last().click();
  await wait(1100);
}

async function endFrom(page, where) {
  await where.getByRole('button', { name: 'Sessiyanı bitir' }).click();
  await wait(400);
  await dlg(page).getByRole('button', { name: 'Sessiyanı bitir' }).click();
  await wait(2200);
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(1500);

  // Platform side first: banner «+15 dəq» and end write the plain words (P:768, P:774).
  await step('platformSide', async () => {
    await startSession(page, 'Closeout platform 12345');
    const banner = bar(page, 'Aktiv sessiya');
    await banner.getByRole('button', { name: '+15 dəq' }).click();
    await wait(900);
    await endFrom(page, banner);
    await nav(page, 'Platforma auditi');
    return (await rows(page)).slice(0, 3);
  });

  // Customer panel: support bar «+15 dəq» and end (FMS P:7567, P:7570).
  await step('customerSide', async () => {
    await startSession(page, 'Closeout panel 12345');
    await bar(page, 'Aktiv sessiya').getByRole('button', { name: 'Müştəri panelinə keç' }).click();
    await wait(2800);
    const support = bar(page, 'Shoomla dəstək');
    await support.getByRole('button', { name: '+15 dəq' }).click();
    await wait(900);
    await endFrom(page, support);
    return { url: page.url() };
  });
  await nav(page, 'Platforma auditi');
  await step('journal', async () => ({ rows: (await rows(page)).slice(0, 5), overflow: await overflow(page) }));
  await nav(page, 'Sessiyalar');
  await step('history', async () => ({ rows: (await rows(page)).slice(0, 5), overflow: await overflow(page) }));
  await nav(page, 'Lisenziya');
  await step('licences', async () => ({ text: await mainText(page), overflow: await overflow(page) }));
  await context.close();
} finally {
  await browser.close();
  writeFileSync(new URL(`r2-1-${width}.json`, outDir), JSON.stringify(r, null, 2));
}
console.log('saved', `r2-1-${width}.json`);
