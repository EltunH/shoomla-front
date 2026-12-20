// LT plantings live check at 1280 / 390: no subtitle, overflow, the «Sezonlar» and row-map «i» open inside the viewport.
// Usage: node scripts/parity/lt/plantings-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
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
      vw: window.innerWidth,
      text: d.textContent.slice(0, 50),
    };
  });
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const p = await openApp(browser, '/plantings', w, h);
    await p.waitForTimeout(1500);
    const texts = await p.evaluate(() =>
      ['Çoxillik əkmələr', 'Sezon = məhsul'].filter((s) =>
        document.querySelector('main').innerText.includes(s),
      ),
    );
    console.log(w, 'list', JSON.stringify({ overflow: await overflow(p), texts }));
    await p.screenshot({ path: `${OUT}plantings-${w}.png`, fullPage: true });

    await p.getByRole('button', { name: 'İdarə et ›' }).first().click();
    const panel = p.getByRole('region', { name: 'Sezonlar' });
    await panel.waitFor();
    await panel.getByRole('heading', { name: 'Sezonlar' }).locator('..').getByRole('button', { name: 'İzah' }).click();
    await p.waitForTimeout(250);
    console.log(w, 'seasons tip', JSON.stringify(await tipBox(p)), 'overflow', await overflow(p));
    await p.screenshot({ path: `${OUT}plantings-${w}-seasons.png` });
    await p.keyboard.press('Escape');
    await p.close();

    const q = await openApp(browser, '/plantings?parcel=f1k1', w, h);
    await q.waitForTimeout(1500);
    const region = q.getByRole('region', { name: 'Alma · 1-ci kvartal' });
    await region.getByRole('button', { name: 'Cərgə xəritəsi' }).click();
    await q.waitForTimeout(500);
    const title = region.getByText('Cərgə bölgüsü', { exact: true }).first();
    await title.scrollIntoViewIfNeeded();
    await title.locator('..').getByRole('button', { name: 'İzah' }).click();
    await q.waitForTimeout(250);
    const noteInMain = await q.evaluate(() =>
      document.querySelector('main').innerText.includes('Zolaq miqyaslıdır'),
    );
    console.log(w, 'rowmap tip', JSON.stringify(await tipBox(q)), 'overflow', await overflow(q), 'noteInMain', noteInMain);
    await q.screenshot({ path: `${OUT}plantings-${w}-rowmap.png` });
    await q.close();
  }
} finally {
  await browser.close();
}
