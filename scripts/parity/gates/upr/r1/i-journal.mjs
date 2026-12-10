// B30: after a dialog save (Zaur f1, money on + Finance «Baxır»), the audit row and its detail: user, farm, diff.
import { join } from 'node:path';
import { chromium, go, level, newPage, OUT, save, signIn } from './lib.mjs';

const R = { errors: {} };
const browser = await chromium.launch();
try {
  const { context, page } = await newPage(browser, 1280, 900, 'f1');
  try {
    await signIn(page, 'sahib@shoomla.az');
    await page.getByRole('button', { name: 'Fərdi icazələr: Zaur Əliyev' }).click();
    const d = page.getByRole('dialog', { name: 'Fərdi icazələr — Zaur Əliyev' });
    await d.getByRole('group', { name: 'Maliyyə' }).waitFor();
    await d.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).click();
    await level(d, 'Maliyyə', 'Baxır').click();
    await d.getByRole('button', { name: 'Yadda saxla', exact: true }).click();
    await d.waitFor({ state: 'detached' });
    await go(page, '/audit');
    await page.waitForTimeout(1800);
    const row = page.getByRole('row').filter({ hasText: 'dəyişdi' }).first();
    R.row = await row.innerText();
    await row.getByRole('button').last().click();
    await page.waitForTimeout(800);
    const detail = page.getByRole('dialog').last();
    R.detail = (await detail.innerText()).split('\n').filter(Boolean);
    await page.screenshot({ path: join(OUT, 'i-journal-detail.png') });
  } catch (error) {
    R.errors.main = String(error).slice(0, 400);
  }
  await context.close();
} finally {
  save('i-journal.json', R);
  await browser.close();
}
