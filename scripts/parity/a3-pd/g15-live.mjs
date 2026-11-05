// A3-PD D2 gate G-15, live in the app: a 409 sapling shortage alert, then a smaller tree count. The alert must go.
// Usage: node scripts/parity/a3-pd/g15-live.mjs
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from './h.mjs';

const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, 'app');
  await openHeaderCreate(p, 'app');
  const d = drawerOf(p, 'app');
  await d.getByRole('button', { name: /^Yeni əkin/ }).click();
  await pick(p, 'app', 'sort axtar…', 'Gala');
  await d.getByPlaceholder('başlanğıc').fill('1');
  await d.getByPlaceholder('son').fill('1');
  const perRow = d.locator('[title^="Hər cərgədə ağac sayı"]');
  await perRow.fill('300');
  await p.waitForTimeout(600);
  await d.getByRole('button', { name: 'Əkməni yarat' }).click();
  await p.waitForTimeout(800);
  const alertText = () => d.getByText(/Anbarda ting çatmır/).count();
  const chip = () =>
    d.evaluate((root) => [...root.querySelectorAll('span')].find((e) => /kifayət edir|Çatmır —/.test(e.innerText))?.innerText ?? null);
  show('after save with 300 a row: alert shown, chip', [await alertText(), await chip()]);
  await perRow.fill('2');
  await p.waitForTimeout(900);
  show('after changing to 2 a row: alert shown, chip', [await alertText(), await chip()]);
} finally {
  await browser.close();
}
