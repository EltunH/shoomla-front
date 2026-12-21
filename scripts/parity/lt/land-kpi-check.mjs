// LT land KPI fix live check: at 390 the 5th card «Mülkiyyət / İcarə» spans the row; on the empty «Test Bağı» it
// reads «—». Usage: node scripts/parity/lt/land-kpi-check.mjs   (app on http://localhost:5173, MSW).
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const kpis = (p) =>
  p.evaluate(() => {
    const label = [...document.querySelectorAll('main p')].find((el) => el.textContent === 'Mülkiyyət / İcarə');
    const card = label?.parentElement;
    const row = card?.parentElement;
    const boxes = [...(row?.children ?? [])].map((el) => {
      const r = el.getBoundingClientRect();
      return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    });
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      split: card?.lastElementChild?.textContent,
      boxes,
    };
  });

const browser = await chromium.launch();
try {
  for (const [login, w] of [
    ['sahib@shoomla.az', 390],
    ['sahib@shoomla.az', 1280],
    ['yeni@shoomla.az', 390],
    ['yeni@shoomla.az', 1280],
  ]) {
    const p = await openApp(browser, '/orchards', w, 900, login);
    await p.waitForTimeout(1500);
    console.log(login, w, JSON.stringify(await kpis(p)));
    await p.screenshot({ path: `${OUT}land-kpi-${login.split('@')[0]}-${w}.png` });
    await p.close();
  }
} finally {
  await browser.close();
}
