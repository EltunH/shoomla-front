// LT3 Kassa live check at 1280 / 390: overflow, every «i» opens inside the viewport, the Today cards are even.
// Usage: node scripts/parity/lt/kassa-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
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
      text: d.textContent.slice(0, 60),
    };
  });
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const p = await openApp(browser, '/finance?tab=cash', w, h);
    await p.waitForTimeout(1500);
    const facts = await p.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      todayCards: [...document.querySelectorAll('main section h3')]
        .filter((h3) => /bu gün/.test(h3.textContent))
        .map((h3) => Math.round(h3.closest('section').getBoundingClientRect().height)),
      kassaCards: [...document.querySelectorAll('main .rounded-card-sm')].map((el) => {
        const r = el.getBoundingClientRect();
        return [Math.round(r.top), Math.round(r.height)];
      }),
      hints: ['çipə klik', 'sətrə klik', 'indi kassada olan real pul', 'Ödəniş günü bu gün'].filter(
        (text) => document.querySelector('main').innerText.includes(text),
      ),
    }));
    console.log(w, JSON.stringify(facts));
    await p.screenshot({ path: `${OUT}kassa-${w}.png`, fullPage: true });
    const tips = p.locator('main button[aria-label="İzah"]');
    const count = await tips.count();
    for (let i = 0; i < count; i++) {
      await tips.nth(i).scrollIntoViewIfNeeded();
      await tips.nth(i).click();
      await p.waitForTimeout(250);
      console.log(w, 'tip', i, JSON.stringify(await tipBox(p)));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(150);
    }
    // The other sections, one at a time.
    for (const name of [/^Alacaq — kənar/, /^Verəcək — kənar/, /^Alacaq — bağlararası/]) {
      await p.getByRole('button', { name }).first().click();
      await p.waitForTimeout(800);
      const heading = p.getByRole('heading', { name }).first();
      await heading.scrollIntoViewIfNeeded();
      await heading.locator('..').getByRole('button', { name: 'İzah' }).click();
      await p.waitForTimeout(250);
      console.log(w, String(name), JSON.stringify(await tipBox(p)));
      await p.keyboard.press('Escape');
    }
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log(w, 'overflow after sections', overflow);
    await p.screenshot({ path: `${OUT}kassa-${w}-interfarm.png` });
    await p.close();
  }
} finally {
  await browser.close();
}
