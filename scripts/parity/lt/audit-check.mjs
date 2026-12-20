// LT «Audit jurnalı» live check at 1280 / 390: overflow, the page subtitle is gone, the immutable line stays. Usage:
// node scripts/parity/lt/audit-check.mjs (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const p = await openApp(browser, '/audit', w, h);
    await p.waitForTimeout(1800);
    const facts = await p.evaluate(() => {
      const text = document.querySelector('main').innerText;
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        subtitle: text.includes('Dəyişməz əməliyyat izi'),
        immutable: text.includes('Dəyişməz jurnal'),
      };
    });
    console.log(w, 'audit', JSON.stringify(facts));
    await p.screenshot({ path: `${OUT}audit-${w}.png` });
    await p.close();
  }
} finally {
  await browser.close();
}
