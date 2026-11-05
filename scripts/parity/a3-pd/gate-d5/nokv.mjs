// Gate D5 (round 1): an orchard with no kvartal (app yeni@ «Test Bağı»): geometry box, lifespan placeholder, save grey.
// Prototype side is the code: plantCalc P:13438 `(pfKv ? … : 0) + ' m'`.
// Usage: node scripts/parity/a3-pd/gate-d5/nokv.mjs
import { chromium, drawerOf, openHeaderCreate, openPlantings, show } from '../h.mjs';

const browser = await chromium.launch();
try {
  for (const w of [1280, 390]) {
    const p = await openPlantings(browser, 'app', w, 'yeni@shoomla.az');
    await openHeaderCreate(p, 'app');
    const d = drawerOf(p, 'app');
    show(`N ${w}`, await d.evaluate((el) => {
      const cap = [...el.querySelectorAll('p')].find((e) => e.innerText.startsWith('Kvartal qeydindən'));
      const save = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Əkməni yarat');
      return {
        geo: cap?.nextElementSibling?.innerText,
        lifePh: el.querySelector('input[placeholder^="boşsa"]')?.placeholder,
        date: el.querySelector('input[type="date"]')?.value,
        save: `${getComputedStyle(save).backgroundColor} disabled=${save.disabled}`,
      };
    }));
  }
} finally {
  await browser.close();
}
