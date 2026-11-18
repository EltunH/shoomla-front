// RC0 (2026-11-18): live check of the lazy locale chunks on the app (behaviour rows 1-3 of the RC0 table).
// Usage: node scripts/parity/s3-rc/rc0-i18n-live.mjs [appUrl]   (default http://localhost:5173, dev server with MSW)
// 1 start az: the login text is Azerbaijani and only the az chunk was fetched; 2 the toggle loads en and switches;
// 3 offline (the en chunk cannot load): the toggle keeps az and the stored choice; 4a a stored en starts in en.
// Row 4b (stored en whose chunk fails at start) is covered by src/shared/i18n/i18n.test.ts only: the MSW service
// worker carries chunk requests past page.route, and without it the app does not start.
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function open({ storedEn = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  if (storedEn)
    await ctx.addInitScript(() =>
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })),
    );
  const page = await ctx.newPage();
  const locales = [];
  page.on('request', (r) => {
    const m = r.url().match(/locales\/(az|en)\.json/);
    if (m) locales.push(m[1]);
  });
  await page.goto(`${APP}/login`);
  await page.getByRole('button', { name: /Daxil ol|Sign in/ }).waitFor();
  return { ctx, page, locales };
}

const submitText = (page) => page.locator('button[type=submit]').innerText();
const toggle = (page) => page.getByRole('button', { name: /Dili dəyiş|Change language/ }).first();

{
  const { ctx, page, locales } = await open();
  show('row1 start az: submit', await submitText(page));
  show('row1 html lang', await page.evaluate(() => document.documentElement.lang));
  show('row1 locale chunks fetched', locales);
  await toggle(page).click();
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  show('row2 after toggle: submit', await submitText(page));
  show('row2 locale chunks fetched', locales);
  await ctx.close();
}
{
  const { ctx, page } = await open();
  await ctx.setOffline(true);
  await toggle(page).click();
  await page.waitForTimeout(800);
  show('row3 offline, after toggle: submit', await submitText(page));
  show('row3 html lang', await page.evaluate(() => document.documentElement.lang));
  show('row3 stored', await page.evaluate(() => localStorage.getItem('shoomla.language')));
  await ctx.close();
}
{
  const { ctx, page } = await open({ storedEn: true });
  show('row4a stored en: submit', await submitText(page));
  await ctx.close();
}
await browser.close();
