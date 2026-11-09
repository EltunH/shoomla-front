// S2 Q55 b live check: a variety / kvartal explain click scrolls Xərc-izahat into view below the sticky top bar; a
// fruit row click does not scroll. Usage: node scripts/parity/s2/maya-scroll.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 800 } })).newPage();
  await page.goto('http://localhost:5173/finance?tab=cost-price');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  const fruit = page.getByRole('button', { name: /^Alma.*sort/ }).first();
  await fruit.waitFor();
  const card = async () =>
    page.evaluate(() => {
      const title = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('Xərc-izahat'));
      const top = title?.getBoundingClientRect().top ?? null;
      const bar = document.querySelector('header')?.getBoundingClientRect().bottom ?? null;
      return { scrollY: Math.round(scrollY), titleTop: top && Math.round(top), barBottom: bar && Math.round(bar) };
    });
  await fruit.click();
  await page.waitForTimeout(800);
  console.log('after fruit row click:', JSON.stringify(await card()));
  await page.getByTitle('Xərc-izahat — bu sorta düşən xərclər').first().click();
  await page.waitForTimeout(1200);
  console.log('after variety click:', JSON.stringify(await card()));
  await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole('button', { name: 'Alma bağı · Kvartal 1', exact: true }).first().click();
  await page.locator('tr[title]').first().click();
  await page.waitForTimeout(1200);
  console.log('after kvartal row click:', JSON.stringify(await card()));
} finally {
  await browser.close();
}
