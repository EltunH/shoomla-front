// LT «Xəbərdarlıqlar» + «Audit jurnalı» live check at 1280 / 390: overflow, the «i» of the period opens inside the
// viewport, the removed texts are gone. Usage: node scripts/parity/lt/alerts-check.mjs (app on http://localhost:5173,
// MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const facts = (p) =>
  p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    gone: ['Bütün modullardan', 'sətrə klik', 'yalnız norma-altı', 'Dəyişməz əməliyyat izi'].filter((text) =>
      document.querySelector('main').innerText.includes(text),
    ),
  }));
const tipBox = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { x: Math.round(r.x), right: Math.round(r.right), vw: window.innerWidth, text: d.textContent.slice(0, 40) };
  });

const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const p = await openApp(browser, '/alerts', w, h);
    await p.waitForTimeout(1800);
    console.log(w, 'alerts', JSON.stringify(await facts(p)));
    await p.screenshot({ path: `${OUT}alerts-${w}.png` });
    await p.getByRole('button', { name: /^Sahə · \d+$/ }).click();
    await p.waitForTimeout(800);
    await p.locator('main button[aria-label="İzah"]').first().click();
    await p.waitForTimeout(250);
    console.log(w, 'alerts tip', JSON.stringify(await tipBox(p)));
    await p.screenshot({ path: `${OUT}alerts-period-${w}.png` });
    await p.close();
    const a = await openApp(browser, '/audit', w, h);
    await a.waitForTimeout(1800);
    console.log(w, 'audit', JSON.stringify(await facts(a)));
    await a.screenshot({ path: `${OUT}audit-${w}.png` });
    await a.close();
  }
} finally {
  await browser.close();
}
