// LT «Materiallar & Anbar» live check at 1280 / 390: overflow, every «i» opens inside the viewport, the tara card
// heads and the stock cards keep even heights. Usage: node scripts/parity/lt/materials-check.mjs (app on
// http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const tipBox = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { x: Math.round(r.x), right: Math.round(r.right), vw: window.innerWidth, text: d.textContent.slice(0, 50) };
  });
const tryTips = async (p, w, label) => {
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
const facts = (p) =>
  p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    heads: [...document.querySelectorAll('main section h2')].map((h) => {
      const r = h.closest('section').getBoundingClientRect();
      return [h.textContent.slice(0, 16), Math.round(r.top), Math.round(r.height)];
    }),
    gone: ['3 vəziyyətli', 'Reyestrə güzgü', 'Hərəkət yalnız qəbzlə', 'yer sətrinə klik', 'cərgənin payı', 'Pay təxminidir'].filter(
      (text) => document.querySelector('main').innerText.includes(text),
    ),
  }));

const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    for (const [label, path, click] of [
      ['stock', '/materials', null],
      ['mirror', '/materials', /^Texnika/],
      ['tara', '/materials', /^Tara$/],
      ['row', '/orchards/f1k1?row=1', null],
    ]) {
      const p = await openApp(browser, path, w, h);
      await p.waitForTimeout(1500);
      if (click) {
        await p.getByRole('button', { name: click }).first().click();
        await p.waitForTimeout(1200);
      }
      console.log(w, label, JSON.stringify(await facts(p)));
      await p.screenshot({ path: `${OUT}materials-${label}-${w}.png`, fullPage: true });
      await tryTips(p, w, label);
      await p.close();
    }
  }
} finally {
  await browser.close();
}
