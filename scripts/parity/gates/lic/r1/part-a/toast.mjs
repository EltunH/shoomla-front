// Part A 1280: record toast + head alert refresh (a19 / A-18), untouched outside click (a23).
// Usage: node scripts/parity/gates/lic/r1/part-a/toast.mjs
import { cells, chromium, day, dialogCount, newPage, profileTab, save, signIn, wait } from './lib.mjs';

const r = {};
const browser = await chromium.launch();
const heads = (page) => page.evaluate(() => [...document.querySelectorAll('div')].filter((d) => /^(Ödəniş gecikib|Ödəniş yaxınlaşır|Ödəniş qeydi yoxdur ·)/.test(d.textContent ?? '') && d.children.length < 3).map((d) => d.textContent).slice(0, 2));
try {
  const { page } = await newPage(browser, 1280, 900);
  await signIn(page);
  await profileTab(page, 'org-2');
  r.headBefore = await heads(page);
  await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
  await wait(300);
  await page.mouse.click(5, 450);
  await wait(300);
  r.untouchedOutsideClosed = (await dialogCount(page)) === 0;
  await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
  const D = page.getByRole('dialog', { name: 'Ödəniş qeyd et' });
  await D.getByLabel(/Məbləğ/).fill('180');
  await D.getByLabel(/^Ödənilib/).fill(day(60));
  await D.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(700);
  r.toast = await page.getByText('Ödəniş qeyd olundu').count();
  await wait(1000);
  r.headAfter = await heads(page);
  r.cellsAfter = await cells(page);
  r.first = await page.locator('[data-testid="lic-payments"] li').first().innerText();
} catch (e) {
  r.error = String(e);
} finally {
  await browser.close();
}
save('toast-1280.json', r);
console.log(JSON.stringify(r));
