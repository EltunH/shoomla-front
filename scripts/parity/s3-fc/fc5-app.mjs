// S3 group FC, slice FC5: finance nits on http://localhost:5173 (docs/inventory/drafts/finance-nits-fc5.md B-1 .. B-16).
// MSW state lives per page load.
// Usage: node scripts/parity/s3-fc/fc5-app.mjs [width]
//   B-1 .. B-3 margin card before and after a loss-making sale (written through «Yeni gəlir»), B-5 .. B-8 salary
//   dialog texts, B-11 Maya line detail width, B-12 .. B-15 Ziyan header and journal-only note, B-16 status lists.
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const margin = (p) =>
  p.evaluate(() => {
    const label = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Xalis marja');
    const box = label?.parentElement;
    if (!box) return null;
    const s = (el) => getComputedStyle(el);
    return {
      text: box.innerText.replace(/ /g, ' ').replace(/\n/g, ' | '),
      boxBg: s(box).backgroundColor,
      boxBorder: s(box).borderColor,
      labelColor: s(label).color,
      figureColor: s(label.nextElementSibling).color,
    };
  });
const dialogText = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    return d ? d.innerText.replace(/ /g, ' ').split('\n').map((x) => x.trim()).filter(Boolean) : null;
  });
const pick = async (p, d, label, query, option) => {
  await d.getByRole('combobox', { name: label }).fill(query);
  await wait(p, 300);
  await p.getByRole('option', { name: option }).first().click();
  await wait(p, 300);
};

try {
  await step('B-1 margin', async () => {
    const p = await openApp(browser, '/finance', width);
    await wait(p, 1500);
    show('B-3 margin before', await margin(p));
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await wait(p, 900);
    const d = p.getByRole('dialog', { name: 'Yeni gəlir' });
    await pick(p, d, /^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await d.getByRole('textbox', { name: /^Miqdar/ }).fill('100000');
    await d.getByRole('textbox', { name: /^Qiymət/ }).fill('0,01');
    await pick(p, d, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(p, d, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await wait(p, 900);
    const phi = d.getByRole('textbox', { name: /PHI|səbəb/i });
    if (await phi.count()) await phi.first().fill('Yalnız şirəyə gedir');
    await d.getByRole('button', { name: 'Gəliri qeyd et' }).click();
    await wait(p, 2000);
    show('B-1 margin after a 100 000 kq × 0,01 ₼ Fuji sale', await margin(p));
    await p.context().close();
  });

  await step('B-5 salary', async () => {
    const p = await openApp(browser, '/finance?tab=opex', width);
    await wait(p, 1500);
    await p.getByRole('button', { name: 'Maaş hesabla' }).first().click();
    await wait(p, 1200);
    const d = p.getByRole('dialog').last();
    await d.getByRole('button', { name: 'ⓘ necə işləyir' }).click();
    await wait(p, 400);
    const lines = await dialogText(p);
    show('B-5 info', lines?.find((x) => x.startsWith('Maaş işçinin')) ?? null);
    show('B-6 early (this month)', lines?.find((x) => x.includes('hələ bitməyib')) ?? null);
    const month = d.getByLabel('Ay');
    await month.fill('2026-12');
    await wait(p, 1200);
    show('B-8 early (future month)', (await dialogText(p))?.find((x) => x.includes('hələ bitməyib')) ?? null);
    await month.fill('2026-10');
    await wait(p, 1200);
    show('B-7 early (past month)', (await dialogText(p))?.find((x) => x.includes('hələ bitməyib')) ?? null);
    const box = await d.boundingBox();
    show('B-5 dialog box', `${Math.round(box.width)}x${Math.round(box.height)}`);
    await p.context().close();
  });

  await step('B-11 maya line', async () => {
    const p = await openApp(browser, '/finance?tab=cost-price', width);
    await wait(p, 1500);
    await p.getByTitle('Ətraflı bax — ümumi məbləğ, pay, bölgü qaydası').first().click();
    await wait(p, 900);
    const d = p.getByRole('dialog').last();
    const box = await d.boundingBox();
    show('B-11 line detail', { title: (await dialogText(p))?.[0], box: `${Math.round(box.width)}x${Math.round(box.height)}` });
    await p.context().close();
  });

  await step('B-14 ziyan', async () => {
    const p = await openApp(browser, '/finance?tab=write-offs', width);
    await wait(p, 1500);
    show('B-14 header buttons', await p.evaluate(() => [...document.querySelectorAll('header button, main button')].slice(0, 6).map((b) => b.innerText.trim()).filter(Boolean)));
    await p.getByRole('button', { name: 'Yeni', exact: true }).first().click();
    await wait(p, 900);
    const d = p.getByRole('dialog').last();
    const category = d.getByRole('combobox', { name: 'Kateqoriya' });
    for (const value of ['PRODUCE', 'OTHER', 'MATERIAL', 'MACHINERY', 'INFRASTRUCTURE']) {
      await category.selectOption(value);
      await wait(p, 500);
      show(`B-12/13 ${value} journal-only note`, (await dialogText(p))?.some((x) => x.includes('yalnız jurnala')) ?? null);
    }
    await p.context().close();
    const v = await openApp(browser, '/finance?tab=write-offs', width, 900, 'baxis@shoomla.az');
    await wait(v, 1500);
    show('B-15 Baxış «Yeni»', await v.getByRole('button', { name: 'Yeni', exact: true }).count());
    await v.context().close();
  });

  await step('B-16 lists', async () => {
    const p = await openApp(browser, '/finance?tab=opex', width);
    await wait(p, 1500);
    show('B-16 Məsrəf status', await p.locator('select').evaluateAll((s) => s.map((x) => [...x.options].map((o) => o.text)).find((o) => o.includes('ləğv'))));
    await p.goto(p.url().replace('tab=opex', 'tab=capex'));
    await wait(p, 1500);
    show('B-16 Sərmayə status', await p.locator('select').evaluateAll((s) => s.map((x) => [...x.options].map((o) => o.text)).find((o) => o.includes('ləğv'))));
    await p.context().close();
  });
} finally {
  await browser.close();
}
