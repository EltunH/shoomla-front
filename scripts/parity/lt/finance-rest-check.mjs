// LT3 Məsrəf, Saxlama lotları, Ziyan, Göndərmələr live check at 1280 / 390: overflow, every «i» opens inside the
// viewport, the removed texts are gone, the year stays visible in the Məsrəf select.
// Usage: node scripts/parity/lt/finance-rest-check.mjs   (app on http://localhost:5173, MSW). PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const GONE = ['işçilik, dərman', 'Ödənilməmiş borclar', 'SATIŞSIZ', 'Ayrıca uçotdur', 'İllik təkrarlanan'];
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
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    for (const tab of ['opex', 'storage-lots', 'write-offs', 'shipments']) {
      const p = await openApp(browser, `/finance?tab=${tab}`, w, h);
      await p.waitForTimeout(1800);
      const facts = await p.evaluate((gone) => {
        const main = document.querySelector('main').innerText;
        const year = document.querySelector('main select[aria-label="İl"]');
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          gone: gone.filter((text) => main.includes(text)),
          yearSelect: year ? year.selectedOptions[0]?.textContent : null,
          ziyanRule: main.includes('Ziyan MƏSRƏF DEYİL'),
        };
      }, GONE);
      console.log(w, tab, JSON.stringify(facts));
      await p.screenshot({ path: `${OUT}finance-rest-${tab}-${w}.png`, fullPage: true });
      const tips = p.locator('main button[aria-label="İzah"]');
      const count = await tips.count();
      for (let i = 0; i < count; i++) {
        await tips.nth(i).scrollIntoViewIfNeeded();
        await tips.nth(i).click();
        await p.waitForTimeout(250);
        console.log(w, tab, 'tip', i, JSON.stringify(await tipBox(p)));
        await p.keyboard.press('Escape');
        await p.waitForTimeout(150);
      }
      await p.close();
    }
  }
} finally {
  await browser.close();
}
