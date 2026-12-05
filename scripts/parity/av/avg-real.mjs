// AVG on the real backend app (http://localhost:5180): ONE Sahib login, in-app navigation only (BR-02), no write.
// The lots tab at 1280 and 390: requests, and when a lot opens, its head buttons and the SORT column width.
// Usage: node scripts/parity/av/avg-real.mjs
import { chromium } from '@playwright/test';
import { show, wait, step } from './a-lib.mjs';

const APP = 'http://localhost:5180';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const seen = [];
page.on('response', (response) => {
  const url = new URL(response.url());
  if (/^\/v1\/finance\/(storage-)?lots/.test(url.pathname)) seen.push(`${response.request().method()} ${url.pathname} ${response.status()}`);
});
const tab = async (re) => {
  const strip = page.locator('main [aria-pressed]:visible').filter({ hasText: re });
  if (await strip.count()) await strip.first().click();
  else {
    await page.locator('main button[aria-expanded]:visible').first().click();
    await wait(page, 500);
    await page.locator('button:visible').filter({ hasText: re }).first().click();
  }
  await wait(page, 1500);
};

try {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 2000);
  await page.getByRole('navigation').getByRole('link', { name: 'Maliyyə' }).first().click();
  await wait(page, 1500);
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await wait(page, 800);
    await step(`lots ${w}`, async () => {
      await tab(/^Saxlama/);
      show(`${w} url`, new URL(page.url()).search);
      const open = page.getByRole('button', { name: /LT-\d+ — lot kartını aç/ });
      show(`${w} lot openers`, await open.count());
      if (await open.count()) {
        await open.first().click();
        await wait(page, 1500);
        const d = page.locator('[role="dialog"]').last();
        show(`${w} close buttons`, await d.getByRole('button', { name: 'Bağla' }).count());
        show(`${w} SORT`, await d.getByText('SORT', { exact: true }).first().evaluate((e) => e.getBoundingClientRect().width));
        await d.getByRole('button', { name: 'Bağla' }).last().click();
        await wait(page, 700);
      } else show(`${w} main text`, (await page.locator('main').innerText()).split('\n').filter(Boolean).slice(-6));
    });
  }
  show('requests', seen);
} finally {
  await browser.close();
}
