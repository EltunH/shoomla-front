// LT2 live check: the dashboard after the text pass at 1280 / 960 / 390 (card heights per row, overflow, one «i» open).
// Usage: node scripts/parity/lt/dash-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [960, 1000],
    [390, 844],
  ]) {
    const p = await openApp(browser, '/', w, h);
    await p.waitForTimeout(800);
    const rows = await p.evaluate(() => {
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { y: Math.round(r.y), h: Math.round(r.height), w: Math.round(r.width) };
      };
      const region = (name) => [...document.querySelectorAll('section')].find((s) => s.getAttribute('aria-labelledby') && document.getElementById(s.getAttribute('aria-labelledby'))?.textContent === name);
      const cards = (sec) => (sec ? [...sec.querySelectorAll('a')].map(box) : []);
      return {
        hero: [...document.querySelectorAll('main a')].slice(0, 3).map(box),
        debts: cards(region('Borclar')),
        years: cards(region('Gəlir–xərc · Sərmayə · Ziyan')),
        strip: document.querySelector('section[aria-label="Siqnallar"]')?.innerText.replace(/\n/g, ' | '),
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    console.log(w, JSON.stringify(rows));
    await p.screenshot({ path: `${OUT}dash-${w}.png`, fullPage: w === 390 });
    if (w === 1280) {
      await p.getByRole('button', { name: 'İzah' }).nth(1).click();
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${OUT}dash-1280-tip.png`, clip: { x: 236, y: 60, width: 1044, height: 400 } });
    }
  }
} finally {
  await browser.close();
}
