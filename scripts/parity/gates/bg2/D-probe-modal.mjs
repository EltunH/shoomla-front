// Gate BG2 probe: the role modal's markup around one module row (selector discovery). Usage: node D-probe-modal.mjs
import { chromium, open, wait } from './lib.mjs';

const browser = await chromium.launch();
const { page } = await open(browser, { email: 'sahib@shoomla.az', path: '/registry/users' });
await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
await wait(page, 700);
console.log(await page.evaluate(() => {
  const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
  const el = [...d.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'Aqronomluq');
  let box = el;
  for (let i = 0; i < 4 && box; i += 1) box = box.parentElement;
  return box?.outerHTML.slice(0, 2500);
}));
await browser.close();
