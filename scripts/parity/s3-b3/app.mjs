// S3 B3 F2-02 in the app (dev server 5173, MSW): the same reads as proto.mjs — Ziyan «Material» with a kvartal takes
// the kvartal's field material. Usage: node scripts/parity/s3-b3/app.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();
const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
await p.goto('http://localhost:5173/finance?tab=write-offs');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1000);
const dialog = () => p.getByRole('dialog', { name: 'Ziyan qeydi' });
const notes = () =>
  dialog().evaluate((d) => [...d.querySelectorAll('p')].map((e) => {
    const c = getComputedStyle(e);
    return `${e.innerText.trim().slice(0, 90)} | ${c.fontSize} ${c.color} bg ${c.backgroundColor} border ${c.borderTopColor}`;
  }));
const options = async (name) => {
  const box = dialog().getByRole('combobox', { name });
  await box.click();
  await p.waitForTimeout(400);
  return p.getByRole('option').allInnerTexts();
};
const choose = async (name, option) => {
  await dialog().getByRole('combobox', { name }).click();
  await p.getByRole('option', { name: option }).first().click();
  await p.waitForTimeout(500);
};

await p.getByRole('button', { name: 'Yeni qeyd' }).click();
await p.waitForTimeout(500);
await dialog().getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
await p.waitForTimeout(300);
show('Z1 stock label', await dialog().locator('label').filter({ hasText: /^Material/ }).innerText());
show('Z2 kvartal options', await options(/^Kvartal/));
await p.keyboard.press('Escape');
await choose(/^Kvartal/, /^Alma bağı · 1-ci/);
show('Z3 field label', await dialog().locator('label').filter({ hasText: /^Material/ }).innerText());
show('Z3 field notes', await notes());
show('Z4 field material options', await options(/^Material/));
await p.getByRole('option', { name: /^Tros/ }).click();
await p.waitForTimeout(300);
show('Z5 unit / desc', [await dialog().getByRole('textbox', { name: /^Vahid/ }).inputValue(), await dialog().getByRole('textbox', { name: /^Nə zərər/ }).inputValue()]);
const qty = dialog().getByRole('textbox', { name: /^Miqdar/ });
for (const v of ['', '0', '2,5', '99999999']) {
  await qty.fill(v);
  await p.waitForTimeout(700);
  show(`Z6 qty «${v}»`, (await notes()).filter((n) => /Qalıqdan|Dəyər partiya|qiymətsiz/.test(n)));
}
await qty.fill('5');
await p.waitForTimeout(700);
await dialog().getByRole('button', { name: 'Qeyd et' }).click();
await p.waitForTimeout(900);
show('Z8 toasts / open', [await p.locator('[data-toast]').allInnerTexts().catch(() => []), await dialog().count()]);
const row = p.getByRole('button', { name: /Tros — Alma bağı · 1-ci kvartal/ }).first();
show('Z9 row', (await row.locator('xpath=..').innerText().catch(() => '')).replace(/\n/g, ' | '));
await row.click().catch(() => {});
await p.waitForTimeout(500);
show('Z10 detail', (await p.getByRole('dialog').innerText().catch(() => '')).split('\n').filter(Boolean));
await p.keyboard.press('Escape');
await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).last().click().catch(() => {});
await p.waitForTimeout(300);
await p.getByRole('button', { name: 'Yeni qeyd' }).click();
await p.waitForTimeout(500);
await dialog().getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
await choose(/^Kvartal/, /^Alma bağı · 1-ci/);
show('Z11 field options after the save', await options(/^Material/));
await p.keyboard.press('Escape');
await choose(/^Kvartal/, /^Şaftalı bağı · 1-ci/);
show('Z12 empty kvartal notes', await notes());
await browser.close();
