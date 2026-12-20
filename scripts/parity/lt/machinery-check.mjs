// LT «Texnika» live check at 1280 / 390: overflow, every «i» opens inside the viewport, the KPI tiles of a row are even.
// Usage: node scripts/parity/lt/machinery-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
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
    kpis: [...document.querySelectorAll('main [data-kpi-label]')].map((el) => {
      const r = el.parentElement.getBoundingClientRect();
      return [Math.round(r.top), Math.round(r.height)];
    }),
    gone: ['Motor-saat iş qeydlərindən yığılır', 'Alışda pul kassadan', 'Kənara verilən yanacaq mayaya', 'yanacaq + təmir + digər ÷'].filter(
      (text) => document.querySelector('main').innerText.includes(text),
    ),
  }));

const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    for (const tab of ['', '?tab=implements', '?tab=fuel']) {
      const label = tab || 'self';
      const p = await openApp(browser, `/machinery${tab}`, w, h);
      await p.waitForTimeout(1500);
      const row = p.locator('main button[aria-expanded]:not([aria-label="İzah"])').first();
      if (tab !== '?tab=fuel' && (await row.count())) {
        await row.click();
        await p.waitForTimeout(1000);
      }
      console.log(w, label, JSON.stringify(await facts(p)));
      await p.screenshot({ path: `${OUT}machinery-${label.replace('?tab=', '')}-${w}.png`, fullPage: true });
      await tryTips(p, w, label);
      if (tab !== '?tab=fuel') {
        for (const name of ['Xərclər', 'Dəyər']) {
          const detail = p.getByRole('tab', { name, exact: true });
          if (!(await detail.count())) continue;
          await detail.first().click();
          await p.waitForTimeout(700);
          const tip = p.locator('main [role="tabpanel"] button[aria-label="İzah"]').first();
          if (!(await tip.count())) {
            console.log(w, label, name, 'no tip');
            continue;
          }
          await tip.scrollIntoViewIfNeeded();
          await tip.click();
          await p.waitForTimeout(250);
          console.log(w, label, name, JSON.stringify(await tipBox(p)));
          await p.keyboard.press('Escape');
        }
        console.log(w, label, 'overflow after tabs', await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth));
      }
      await p.close();
    }
  }
} finally {
  await browser.close();
}
