// LT3 Maya + Sərmayə live check at 1280 / 390: overflow, every «i» opens inside the viewport, the capex cards are even
// and fill the row (auto-fit), compared with the old auto-fill on the same two cards.
// Usage: node scripts/parity/lt/maya-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const tipBox = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      right: Math.round(r.right),
      bottom: Math.round(r.bottom),
      vw: window.innerWidth,
      vh: window.innerHeight,
      text: d.textContent.slice(0, 50),
    };
  });
const openTips = async (p, w, label) => {
  const tips = p.locator('main button[aria-label="İzah"]');
  const count = await tips.count();
  for (let i = 0; i < count; i++) {
    await tips.nth(i).scrollIntoViewIfNeeded();
    await tips.nth(i).click();
    await p.waitForTimeout(250);
    console.log(w, label, 'tip', i, JSON.stringify(await tipBox(p)));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(150);
  }
};
const cards = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main .rounded-card-sm')].map((el) => {
      const r = el.getBoundingClientRect();
      return [Math.round(r.top), Math.round(r.width), Math.round(r.height)];
    }),
  );
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const p = await openApp(browser, '/finance?tab=cost-price', w, h);
    await p.waitForTimeout(2000);
    const maya = await p.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      gone: ['sətrə bas', 'bara bas', 'seçimə tabe', 'Proqnoz maya ='].filter((text) =>
        document.querySelector('main').innerText.includes(text),
      ),
    }));
    console.log(w, 'maya', JSON.stringify(maya));
    await p.screenshot({ path: `${OUT}maya-${w}.png`, fullPage: true });
    await openTips(p, w, 'maya');

    await p.goto(new URL('/finance?tab=capex', p.url()).href);
    await p.waitForTimeout(2000);
    const after = await cards(p);
    await p.evaluate(() => {
      const grid = document.querySelector('main .rounded-card-sm').parentElement;
      grid.dataset.old = grid.style.gridTemplateColumns;
      grid.style.gridTemplateColumns = 'repeat(auto-fill,minmax(220px,1fr))';
    });
    const before = await cards(p);
    await p.evaluate(() => {
      document.querySelector('main .rounded-card-sm').parentElement.style.gridTemplateColumns = '';
    });
    const capex = await p.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      gone: ['Niyə ayrılır', 'kassaya və mayaya', 'ağac, dirək'].filter((text) =>
        document.querySelector('main').innerText.includes(text),
      ),
    }));
    console.log(w, 'capex', JSON.stringify(capex), 'cards [top,width,height] auto-fit', JSON.stringify(after), 'auto-fill', JSON.stringify(before));
    await p.screenshot({ path: `${OUT}capex-${w}.png` });
    await openTips(p, w, 'capex');
    await p.close();
  }
} finally {
  await browser.close();
}
