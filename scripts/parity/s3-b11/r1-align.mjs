// S3 B11a gate G-2 re-check: column header SAYI / QİYMƏT vs the row cells (right edges, px) and row heights.
// Usage: node scripts/parity/s3-b11/r1-align.mjs [width] [email]
import { chromium, openApp } from '../proto.mjs';

const browser = await chromium.launch();
const p = await openApp(browser, '/materials', Number(process.argv[2] ?? 1280), 900, process.argv[3] ?? 'sahib@shoomla.az');
await p.getByText('Anbarda', { exact: true }).first().waitFor();
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.locator('section li').first().waitFor();
console.log(JSON.stringify(await p.evaluate(() => {
  const sec = [...document.querySelectorAll('section')].find((s) => /Tara növləri/.test(s.innerText));
  const head = [...sec.querySelectorAll('div[aria-hidden] > span')].map((s) => [s.innerText, Math.round(s.getBoundingClientRect().right)]);
  const rows = [...sec.querySelectorAll('li')].map((li) => [Math.round(li.getBoundingClientRect().height), ...[...li.children].map((c) => [c.innerText.split('\n')[0], Math.round(c.getBoundingClientRect().right)])]);
  return { head, rows: rows.slice(0, 2), headBorder: getComputedStyle(sec.querySelector('div[aria-hidden]')).borderTopWidth };
})));
await browser.close();
