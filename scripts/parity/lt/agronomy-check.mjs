// LT «Aqronomluq» live check at 1280 / 390 (Sahib and Aqronom): overflow, every «i» opens inside the viewport, the old
// hints are gone. Usage: node scripts/parity/lt/agronomy-check.mjs   (app on http://localhost:5173, MSW).
// Writes PNGs to scripts/parity/lt/out.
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
  for (const email of ['sahib@shoomla.az', 'aqronom@shoomla.az']) {
    for (const [w, h] of [
      [1280, 1000],
      [390, 844],
    ]) {
      const p = await openApp(browser, '/agronomy', w, h, email);
      await p.waitForTimeout(1500);
      const facts = await p.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        open: document.querySelector('main h1')?.parentElement?.nextElementSibling?.textContent,
        hints: ['bağ rəhbəri icra edir', 'Aqronom tövsiyə yazır', 'skautinq işlərinin'].filter((text) =>
          document.querySelector('main').innerText.includes(text),
        ),
      }));
      console.log(email, w, JSON.stringify(facts));
      await p.screenshot({ path: `${OUT}agronomy-${email.split('@')[0]}-${w}.png`, fullPage: true });
      const tips = p.locator('main button[aria-label="İzah"]');
      const count = await tips.count();
      for (let i = 0; i < count; i++) {
        await tips.nth(i).scrollIntoViewIfNeeded();
        await tips.nth(i).click();
        await p.waitForTimeout(250);
        console.log(email, w, 'tip', i, JSON.stringify(await tipBox(p)));
        await p.keyboard.press('Escape');
        await p.waitForTimeout(150);
      }
      await p.close();
    }
  }
} finally {
  await browser.close();
}
