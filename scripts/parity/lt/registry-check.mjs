// LT «Reyestr» live check at 1280 / 390: overflow, every «i» opens inside the viewport, the moved notes are gone from
// the page. Usage: node scripts/parity/lt/registry-check.mjs (app on http://localhost:5173, MSW). Writes PNGs to
// scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const tipBox = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { x: Math.round(r.x), right: Math.round(r.right), bottom: Math.round(r.bottom), vw: window.innerWidth, text: d.textContent.slice(0, 40) };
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
    gone: ['Reyestr · Sistem', 'Proqrama girənlər', 'Rol icazələri hər bağda', 'Adlı heyət —', 'Günəmuzd briqada', 'Norma necə'].filter(
      (text) => document.querySelector('main').innerText.includes(text),
    ),
  }));

const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    for (const tab of ['users', 'config', 'staff', 'workers', 'tasks', 'customers']) {
      const p = await openApp(browser, `/registry/${tab}`, w, h);
      await p.waitForTimeout(1800);
      console.log(w, tab, JSON.stringify(await facts(p)));
      await p.screenshot({ path: `${OUT}registry-${tab}-${w}.png`, fullPage: false });
      await tryTips(p, w, tab);
      await p.close();
    }
  }
} finally {
  await browser.close();
}
