// AV3 on the real backend app (http://localhost:5180): ONE Sahib login, in-app navigation only (BR-02). Məsrəf record
// detail (M-12 no «Təsvir» without the flag, M-14 no ×), a sale detail (M-15), the transfer sub (M-20), a movement
// «Bağla» (M-22), the payment / void card padding (M-23), Maya «Sezonları idarə et» (Y-11) and the Xərc-izahat filter
// colour (Y-12). Nothing is saved: every card closes with Escape / «Bağla» / «Ləğv et».
// Usage: node scripts/parity/av/av3-real.mjs
import { chromium } from '@playwright/test';
import { show, wait, step } from './a-lib.mjs';
import { card, styleOf } from './b-lib.mjs';
import { seasonParts } from './av3-lib.mjs';

const APP = 'http://localhost:5180';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const seen = [];
page.on('response', (response) => {
  const url = new URL(response.url());
  if (url.pathname.startsWith('/v1/finance')) seen.push(`${response.request().method()} ${url.pathname} ${response.status()}`);
});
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
/** The finance tab buttons (`aria-pressed`, FinanceTabs.tsx); a tab past the strip sits under «more» (`aria-expanded`). */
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
const escape = async () => {
  await page.keyboard.press('Escape');
  await wait(page, 600);
  show('dialogs open', await page.getByRole('dialog').count());
};
const headButtons = () =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    return d ? [...d.firstElementChild.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.innerText) : null;
  });
const keys = async () => ((await card(page))?.text ?? []).slice(0, 24);

try {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 2000);
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await wait(page, 800);
    await step(`opex ${w}`, async () => {
      await go('Maliyyə');
      await tab(/^Məsrəf/);
      const views = page.locator('main button[aria-label$="ətraflı bax"]:visible');
      show(`${w} opex records`, await views.count());
      if (await views.count()) {
        await views.first().click();
        await wait(page, 1500);
        show(`${w} REC head buttons`, await headButtons());
        show(`${w} REC lines`, await keys());
        await escape();
      }
      const pay = page.locator('main button:visible').filter({ hasText: /^Ödə$/ });
      show(`${w} Ödə buttons`, await pay.count());
      if (await pay.count()) {
        await pay.first().click();
        await wait(page, 1200);
        const c = await card(page);
        show(`${w} PAD pay card`, { box: c?.box, padding: c?.padding, title: c?.text?.[0] });
        await escape();
      }
      const voids = page.locator('main button[aria-label$="ləğv et"]:visible');
      show(`${w} void openers`, await voids.count());
      if (await voids.count()) {
        await voids.first().click();
        await wait(page, 1200);
        const c = await card(page);
        show(`${w} PAD void card`, { box: c?.box, padding: c?.padding, title: c?.text?.[0] });
        await escape();
      }
    });
    await step(`income ${w}`, async () => {
      await tab(/^Gəlir/);
      const views = page.locator('main button[aria-label$="ətraflı bax"]:visible');
      show(`${w} sales`, await views.count());
      if (await views.count()) {
        await views.first().click();
        await wait(page, 1500);
        const text = (await card(page))?.text ?? [];
        show(`${w} SALE`, { lines: text.slice(0, 20), fifo: text.some((x) => /KÖHNƏDƏN YENİYƏ/.test(x)) });
        show(`${w} SALE head buttons`, await headButtons());
        await escape();
      }
    });
    await step(`cash ${w}`, async () => {
      await tab(/^Kassa/);
      const op = page.locator('button:visible').filter({ hasText: /Kassa əməliyyatı/ });
      if (await op.count()) {
        await op.first().click();
        await wait(page, 1200);
        show(`${w} CASHOP subs`, await styleOf(page, 'qalıq', ['fontSize', 'fontWeight', 'color']));
        await escape();
      }
      const mv = page.locator('main tbody tr:visible').filter({ hasText: /₼/ });
      show(`${w} movements`, await mv.count());
      if (await mv.count()) {
        const desc = mv.first().locator('button').first();
        if (await desc.count()) await desc.click();
        else await mv.first().click();
        await wait(page, 1200);
        show(`${w} CLOSE movement Bağla`, await styleOf(page, '^Bağla$', ['fontSize', 'fontWeight', 'padding', 'color']));
        await escape();
      }
    });
    await step(`maya ${w}`, async () => {
      await tab(/^Maya/);
      show(`${w} MAYA seasons parts`, await page.evaluate(seasonParts));
      show(`${w} MAYA filters`, await page.evaluate(() =>
        [...document.querySelectorAll('main select, main input')]
          .filter((e) => e.getBoundingClientRect().width > 0)
          .map((e) => `${e.tagName} ${e.getAttribute('aria-label') || e.placeholder} ${getComputedStyle(e).color} ${getComputedStyle(e).fontSize}`)));
    });
  }
  show('requests', [...new Set(seen)].slice(0, 40));
} finally {
  await browser.close();
}
