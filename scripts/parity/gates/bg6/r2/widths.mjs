// BG6 round 2, G-1 / G-35: modal card widths by the prototype rule (P:59: 880 from 960px up with five or more children;
// record detail P:3444-3530 = title, lines, date box or no-edit note, crew, load card, payments, FIFO note, buttons).
// Record details MS-001 (paid), MS-002 (debt), MS-021 (wage), a sale GS-002 (load card) and the «Maaş hesabla» modal,
// for sahib@ Quba, sahib@ «Bütün bağlar» and baxis@ Quba (no date box): box at ~40 ms after the click (loading) and
// after the load, and its visible blocks. Usage: node scripts/parity/gates/bg6/r2/widths.mjs <width> > <scratch>/w-<w>.txt
import { launch } from '../lock.mjs';
import { go, open, pickFarm, show, step, wait } from '../E/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const box = (page) =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const blocks = [...d.querySelectorAll('div, p')]
      .filter((e) => e.offsetParent && (/bg-canvas|rounded-callout|bg-success-tint/.test(e.className) || (e.tagName === 'P' && e.parentElement?.closest('[role=dialog]') === d)))
      .map((e) => e.innerText.trim().split('\n')[0].slice(0, 28));
    return `${d.innerText.split('\n')[0]} | ${Math.round(r.width)}x${Math.round(r.height)} | ${JSON.stringify(blocks.slice(0, 8))}`;
  });
try {
  for (const [email, farm] of [
    ['sahib@shoomla.az', 'Quba Bağı'],
    ['sahib@shoomla.az', 'Bütün bağlar'],
    ['baxis@shoomla.az', 'Quba Bağı'],
  ]) {
    const { context, page } = await open(browser, { email, path: '/finance?tab=opex', width });
    await pickFarm(page, farm);
    await wait(page, 1200);
    for (const [tab, docNo] of [
      ['opex', 'MS-001'],
      ['opex', 'MS-002'],
      ['opex', 'MS-021'],
      ['income', 'GS-002'],
    ]) {
      await step(`${email} ${farm} ${docNo}`, async () => {
        await go(page, `/finance?tab=${tab}`);
        await wait(page, 700);
        const search = page.getByRole('textbox', { name: /axtar$/ }).first();
        if (await search.count()) await search.fill(docNo);
        await wait(page, 700);
        const exact = page.getByRole('button', { name: `${docNo} — ətraflı bax` }).first();
        await ((await exact.count()) ? exact : page.locator('main tbody tr', { hasText: docNo }).first()).click();
        await wait(page, 40);
        const early = await box(page);
        await wait(page, 1300);
        show(`${email} ${farm} ${docNo}`, { early, loaded: await box(page) });
        await page.keyboard.press('Escape');
        await wait(page, 400);
      });
    }
    if (farm === 'Quba Bağı' && email.startsWith('sahib')) {
      await step('salary', async () => {
        await go(page, '/finance?tab=opex');
        await wait(page, 700);
        await page.getByRole('button', { name: 'Maaş hesabla' }).first().click();
        await wait(page, 1500);
        show('salary modal', await box(page));
      });
    }
    show(`${email} ${farm} overflow`, await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
    await context.close();
  }
} finally {
  await browser.close();
}
