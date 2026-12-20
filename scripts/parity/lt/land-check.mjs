// LT land live check at 1280 / 390: overflow, removed texts gone, the row card «i» opens inside the viewport; empty and
// paged orchards at 1280. Usage: node scripts/parity/lt/land-check.mjs   (app on http://localhost:5173, MSW).
// Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const GONE = [
  'siyahısı və sahələr',
  'hansı göl hansı ərazini suvarır',
  'sort seçin',
  'Cərgəyə klikləyin',
  'material bütöv cərgəyə',
  'üzrə sortlar və ağac sayı',
  'cərgə üzrə cəmi',
];
const facts = (p) =>
  p.evaluate((gone) => {
    const main = document.querySelector('main');
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      gone: gone.filter((text) => main.innerText.includes(text)),
      kpiHeights: [...main.querySelectorAll('.grid > *')]
        .slice(0, 4)
        .map((el) => Math.round(el.getBoundingClientRect().height)),
    };
  }, GONE);
const tipBox = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { x: Math.round(r.x), right: Math.round(r.right), vw: window.innerWidth, text: d.textContent };
  });

const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const list = await openApp(browser, '/orchards', w, h);
    await list.waitForTimeout(1500);
    await list.getByRole('button', { name: 'Filtr' }).click();
    await list.waitForTimeout(500);
    console.log(w, 'list', JSON.stringify(await facts(list)));
    await list.screenshot({ path: `${OUT}land-list-${w}.png`, fullPage: true });
    await list.close();

    const detail = await openApp(browser, '/orchards/f1k1?row=1', w, h);
    await detail.waitForTimeout(1500);
    console.log(w, 'detail', JSON.stringify(await facts(detail)));
    const card = detail.getByTestId('row-card');
    await card.scrollIntoViewIfNeeded();
    await card.getByRole('button', { name: 'İzah' }).click();
    await detail.waitForTimeout(250);
    console.log(w, 'row tip', JSON.stringify(await tipBox(detail)));
    await detail.screenshot({ path: `${OUT}land-detail-${w}.png` });
    await detail.keyboard.press('Escape');
    await detail.close();
  }
  for (const login of ['sezon@shoomla.az', 'yeni@shoomla.az']) {
    const p = await openApp(browser, '/orchards', 1280, 1000, login);
    await p.waitForTimeout(1500);
    console.log(login, JSON.stringify(await facts(p)));
    await p.screenshot({ path: `${OUT}land-${login.split('@')[0]}-1280.png`, fullPage: true });
    await p.close();
  }
} finally {
  await browser.close();
}
