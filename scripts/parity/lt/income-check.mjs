// LT3 Gəlir live check at 1280 / 390: overflow, the season lines, the «i» of «Maya dəyəri», no Ziyan line.
// Usage: node scripts/parity/lt/income-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const p = await openApp(browser, '/finance', w, h);
    await p.waitForTimeout(1500);
    const facts = await p.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      lists: [...document.querySelectorAll('ul[aria-label]')].map((ul) => ({
        name: ul.getAttribute('aria-label'),
        rows: [...ul.querySelectorAll('li')].map((li) => ({
          text: li.textContent.replace(/\s+/g, ' ').trim(),
          h: Math.round(li.getBoundingClientRect().height),
        })),
      })),
      ziyan: document.body.innerText.includes('Ziyan — bu il'),
      rule: document.body.innerText.includes('Maya dəyəri ='),
      tables: document.querySelectorAll('section table').length,
      tips: document.querySelectorAll('button[aria-label="İzah"]').length,
    }));
    console.log(w, JSON.stringify(facts));
    await p.screenshot({ path: `${OUT}income-${w}.png`, fullPage: false });
    await p.getByText('Maya dəyəri', { exact: true }).locator('..').getByRole('button').click();
    await p.waitForTimeout(300);
    const tip = await p.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      if (!d) return null;
      const r = d.getBoundingClientRect();
      return { x: Math.round(r.x), r: Math.round(r.right), vw: window.innerWidth, text: d.textContent.slice(0, 90) };
    });
    console.log(w, 'tip', JSON.stringify(tip));
    await p.screenshot({ path: `${OUT}income-${w}-tip.png` });
    await p.close();
  }
} finally {
  await browser.close();
}
