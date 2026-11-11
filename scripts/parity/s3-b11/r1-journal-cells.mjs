// S3 B11c gate G-1 re-check: the first journal row, each cell's height and its content's height / line height.
import { chromium, openApp } from '../proto.mjs';

const browser = await chromium.launch();
const p = await openApp(browser, '/materials', 1280, 900, 'sahib@shoomla.az');
await p.getByText('Anbarda', { exact: true }).first().waitFor();
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.locator('tbody tr').first().waitFor();
console.log(JSON.stringify(await p.locator('tbody tr').first().evaluate((tr) => [...tr.cells].map((td) => {
  const c = td.firstElementChild ?? td;
  const cs = getComputedStyle(c);
  return [Math.round(td.getBoundingClientRect().height), Math.round(c.getBoundingClientRect().height), cs.lineHeight, cs.fontSize, getComputedStyle(td).lineHeight];
}))));
await browser.close();
