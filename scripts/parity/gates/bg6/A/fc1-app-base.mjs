// Gate BG6 checker A: app «TARİXİ DÜZƏLT» box (FC1 D-1 .. D-10, D-14, D-18; B-1 .. B-7, B-15 .. B-17, B-22), Sahib.
// Usage: node scripts/parity/gates/bg6/A/fc1-app-base.mjs <width> > <scratch>/A-fc1-app-base-<width>.txt
import { box, dialog, flush, open, overflow, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { dateBoxStyles } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const search = async (p, text) => {
  await p.locator('main input[placeholder^="axtar"]').first().fill(text, { timeout: 8000 });
  await wait(p, 900);
};
const openRecord = async (p, docNo) => {
  await search(p, docNo);
  await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
  await wait(p, 900);
};
const setDate = async (p, value) => {
  await dialog(p).locator('input[type=date]').fill(value);
  await wait(p, 300);
  return dateBoxStyles(p);
};
const closeBtn = (p) => dialog(p).getByRole('button', { name: 'Bağla' }).last();

const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  await wait(p, 900);
  await step('B-1', async () => {
    await openRecord(p, 'MS-002');
    show('B-1 dialog', await box(dialog(p)));
    show('B-1 box at open', await dateBoxStyles(p));
    show('B-1 date line', (await dialog(p).innerText()).split('\n').filter((x) => /^\d{2}\.\d{2}\.\d{4}/.test(x)).slice(0, 2));
    show('overflow', String(await overflow(p)));
  });
  await step('B-22', async () => {
    await dialog(p).locator('input[type=date]').focus();
    await p.keyboard.press('Tab');
    await wait(p, 200);
    show('B-22 focus + Tab button', (await dateBoxStyles(p)).button);
  });
  for (const [tag, value] of [
    ['B-2 same date 2026-09-15', '2026-09-15'],
    ['B-3 empty', ''],
    ['B-4 later 2026-09-20', '2026-09-20'],
    ['B-6 earlier 2026-09-01', '2026-09-01'],
    ['B-7 2099-01-01', '2099-01-01'],
    ['invalid 2026-02-30', '2026-02-30'],
  ]) {
    await step(tag, async () => {
      const b = await setDate(p, value);
      show(tag, { input: b.input, button: b.button, gap: b.gap, red: b.red });
    });
  }
  await step('B-15 outside click', async () => {
    await setDate(p, '2026-09-10');
    await p.mouse.click(5, 450);
    await wait(p, 500);
    show('B-15 dialogs after outside click', await p.locator('[role=dialog]').count());
  });
  await step('B-16 Bağla + reopen', async () => {
    if (!(await p.locator('[role=dialog]').count())) await openRecord(p, 'MS-002');
    await setDate(p, '2026-09-10');
    await closeBtn(p).click();
    await wait(p, 500);
    await p.getByRole('button', { name: 'MS-002 — ətraflı bax' }).first().click();
    await wait(p, 900);
    show('B-16 reopen', (await dateBoxStyles(p)).input);
  });
  await step('B-15 Escape', async () => {
    await setDate(p, '2026-09-10');
    await p.keyboard.press('Escape');
    await wait(p, 500);
    show('B-15 dialogs after Escape', await p.locator('[role=dialog]').count());
  });
  await step('B-17 void MS-006', async () => {
    await openRecord(p, 'MS-006');
    show('B-17 MS-006', await dateBoxStyles(p));
    show('B-17 MS-006 state', (await dialog(p).innerText()).split('\n').filter((x) => /Status|ləğv/i.test(x)).slice(0, 3));
    await closeBtn(p).click();
    await wait(p, 400);
  });
  await step('B-17 purchase', async () => {
    await search(p, 'MA-');
    const btn = p.getByRole('button', { name: /^MA-\d+ — ətraflı bax/ }).first();
    show('purchase rows', await p.getByRole('button', { name: /^MA-\d+ — ətraflı bax/ }).count());
    if (await btn.count()) {
      await btn.click();
      await wait(p, 900);
      show('B-17 purchase title', (await dialog(p).innerText()).split('\n')[0]);
      show('B-17 purchase', await dateBoxStyles(p));
      await closeBtn(p).click();
      await wait(p, 400);
    }
  });
  flush('app', log);
} finally {
  await browser.close();
}
