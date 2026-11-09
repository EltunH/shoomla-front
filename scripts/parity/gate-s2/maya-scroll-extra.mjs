// Gate S2 round 1, Q55 b edges: reduced motion (scrollY right after the click), the same sort clicked again after
// scrolling back to the top, the Əkmələr deep link `?variety=` (must not scroll), the filter set, and other roles.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/maya-scroll-extra.mjs
//   [width] [email] [reduce|no-preference]
import { chromium } from '@playwright/test';
import { signIn, hScroll, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const motion = process.argv[4] ?? 'no-preference';
const browser = await chromium.launch();
try {
  const page = await (
    await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: motion })
  ).newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  await page.goto('http://localhost:5173/finance?tab=cost-price');
  await signIn(page, email);
  const fruit = page.getByRole('button', { name: /^Alma.*sort/ }).first();
  await fruit.waitFor();
  const card = () =>
    page.evaluate(() => {
      const title = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('Xərc-izahat'));
      return { scrollY: Math.round(scrollY), titleTop: title && Math.round(title.getBoundingClientRect().top) };
    });
  const filters = () =>
    page.evaluate(() => {
      const title = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('Xərc-izahat'));
      const section = title?.closest('section');
      return [...(section?.querySelectorAll('select, input') ?? [])].map((el) => el.value).filter(Boolean);
    });
  await fruit.click();
  const sort = page.getByTitle('Xərc-izahat — bu sorta düşən xərclər').first();
  await sort.click();
  await page.waitForTimeout(30);
  show('30 ms after sort click', await card());
  await page.waitForTimeout(900);
  show('900 ms after sort click', await card());
  show('filters', await filters());
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(200);
  await sort.click();
  await page.waitForTimeout(900);
  show('same sort again from the top', await card());
  show('filters again', await filters());
  show('h-scroll', await hScroll(page));
  // Deep link like «Maya izahatına bax ›» (P:14486): the page starts at the top.
  const variety = 'var-f1-golden'; // Golden, Alma bağı (src/mocks/fieldWork.ts:334)
  await page.goto(`http://localhost:5173/finance?tab=cost-price&variety=${variety}`);
  await page.getByRole('button', { name: /^Alma.*sort/ }).first().waitFor();
  await page.waitForTimeout(1200);
  show(`deep link ?variety=${variety}`, await card());
  show('deep link filters', await filters());
  show('console errors', errors);
} finally {
  await browser.close();
}
