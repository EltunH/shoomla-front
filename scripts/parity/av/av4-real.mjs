// AV4 on the real backend app (http://localhost:5180): ONE Sahib login, in-app navigation only (BR-02). Ziyan «Yeni» →
// Texnika options and the price hint (F2-04), the value card width (F2-11), the lot purchase «Ödəyən» (F2-08), the lot
// card cap (F2-12), the load card's expense drawer add list (F2-16). Nothing is saved: every form closes unsaved.
// Usage: node scripts/parity/av/av4-real.mjs
import { chromium } from '@playwright/test';
import { show, wait, step } from './a-lib.mjs';
import { card, selects } from './b-lib.mjs';

const APP = 'http://localhost:5180';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const seen = [];
page.on('response', (response) => {
  const url = new URL(response.url());
  if (/^\/v1\/(machines|machine-types|finance\/cash-persons|finance\/lots|finance\/shipments)/.test(url.pathname))
    seen.push(`${response.request().method()} ${url.pathname} ${response.status()}`);
});
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
const openMenu = async () => {
  if ((page.viewportSize()?.width ?? 1280) >= 820) return;
  await page.locator('header button:visible').first().click();
  await wait(page, 700);
};
const go = async (name) => {
  await openMenu();
  await page.getByRole('navigation').getByRole('link', { name }).first().click();
  await wait(page, 1500);
};
const tab = async (re) => {
  const strip = page.locator('main [aria-pressed]:visible').filter({ hasText: re });
  if (await strip.count()) await strip.first().click();
  else {
    await page.locator('main button[aria-expanded]:visible').first().click();
    await wait(page, 500);
    await page.locator('button:visible').filter({ hasText: re }).first().click();
  }
  await wait(page, 1500);
  show('tab', `${re} → ${new URL(page.url()).search}`);
};
const dlg = () => page.locator('[role="dialog"]').last();
const close = async () => {
  const b = dlg().getByRole('button', { name: /^(İmtina|Ləğv et|Bağla)$/ });
  if (await b.count()) await b.last().click();
  else await page.keyboard.press('Escape');
  await wait(page, 700);
  show('dialogs open', await page.getByRole('dialog').count());
};
const geo = async (loc) =>
  (await loc.count())
    ? loc.first().evaluate((e) => {
        const r = e.getBoundingClientRect();
        const c = getComputedStyle(e);
        return `${e.tagName} ${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10} maxH ${c.maxHeight}`;
      })
    : 'none';

try {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 2000);
  await go('Maliyyə');
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await wait(page, 800);
    await step(`ziyan ${w}`, async () => {
      await tab(/^Ziyan/);
      const values = page.locator('main button:visible').filter({ hasText: /₼ dəyər/ });
      show(`${w} value openers`, await values.count());
      if (await values.count()) {
        await values.first().click();
        await wait(page, 1000);
        show(`${w} ZYVAL card`, { box: (await card(page))?.box, geo: await geo(dlg()) });
        await close();
      }
      await page.locator('main button:visible').filter({ hasText: /^Yeni$/ }).first().click();
      await wait(page, 1200);
      const cat = dlg().locator('select').filter({ has: page.locator('option', { hasText: 'Texnika' }) }).first();
      await cat.selectOption({ label: 'Texnika' });
      await wait(page, 2000);
      show(`${w} ZYTEX selects`, (await selects(page)).filter((s) => /maşın seçin/.test(s)));
      const mach = dlg().locator('select').filter({ has: page.locator('option', { hasText: /maşın seçin/ }) }).first();
      if ((await mach.locator('option').count()) > 1) {
        await mach.selectOption({ index: 1 });
        await wait(page, 800);
        show(`${w} ZYTEX description`, await dlg().getByRole('textbox', { name: /^Nə zərər gördü/ }).inputValue());
        show(`${w} ZYTEX hint`, await dlg().locator('p').filter({ hasText: /maşının tam qiyməti DEYİL/ }).allInnerTexts());
      }
      await close();
    });
    await step(`lots ${w}`, async () => {
      await tab(/^Saxlama/);
      const opens = page.getByRole('button', { name: /— lot kartını aç$/ });
      show(`${w} lot openers`, await opens.count());
      if (await opens.count()) {
        await opens.first().click();
        await wait(page, 1500);
        const c = await card(page);
        show(`${w} LOTCAP`, { box: c?.box, maxHeight: c?.maxHeight, title: c?.text?.[0] });
        await close();
      }
      const add = page.locator('button:visible').filter({ hasText: /^Yeni lot$/ });
      if (await add.count()) {
        await add.first().click();
        await wait(page, 1200);
        await dlg().getByRole('button', { name: /^Alış/ }).first().click();
        await wait(page, 2000);
        const od = dlg().getByRole('combobox', { name: /^Ödəyən/ });
        show(`${w} LOTFORM Ödəyən`, (await od.count()) ? await od.inputValue() : 'none');
        await close();
      }
    });
    await step(`ship ${w}`, async () => {
      await tab(/^Göndərmə/);
      const opens = page.getByRole('button', { name: /— partiya kartını aç$/ });
      show(`${w} load openers`, await opens.count());
      if (!(await opens.count())) return;
      await opens.first().click();
      await wait(page, 1500);
      const addCost = page.locator('button:visible').filter({ hasText: /Xərc əlavə et/ });
      show(`${w} addCost`, await addCost.count());
      if (!(await addCost.count())) return close();
      await addCost.first().click();
      await wait(page, 2000);
      show(`${w} SHIP add list`, (await selects(page)).filter((s) => /göndərmə/.test(s)));
      show(`${w} SHIP alerts`, await dlg().getByRole('alert').allInnerTexts());
      await close();
    });
  }
  show('requests', [...new Set(seen)].slice(0, 40));
  show('console errors', errors.slice(0, 10));
} finally {
  await browser.close();
}
