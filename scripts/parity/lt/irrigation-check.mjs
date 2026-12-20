// LT «Suvarma & Göllər» live check at 1280 / 390: no horizontal overflow on each tab, the subtitle is gone.
// Usage: node scripts/parity/lt/irrigation-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const p = await openApp(browser, '/irrigation', w, h);
    await p.waitForTimeout(1500);
    for (const tab of ['Suvarma qrafiki', 'Jurnal', 'Göllər']) {
      await p.getByRole('tab', { name: tab }).click();
      await p.waitForTimeout(800);
      const facts = await p.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        h1: document.querySelector('main h1')?.textContent,
        sub: document.querySelector('main h1')?.parentElement?.querySelector('p')?.textContent ?? null,
        hints: ['ölçü saatla'].filter((text) => document.querySelector('main').innerText.includes(text)),
      }));
      console.log(w, tab, JSON.stringify(facts));
      await p.screenshot({ path: `${OUT}irrigation-${w}-${tab.split(' ')[0]}.png`, fullPage: true });
    }
    await p.close();
  }
} finally {
  await browser.close();
}
