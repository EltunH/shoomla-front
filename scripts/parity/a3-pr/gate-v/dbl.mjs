// Gate A3-PR V: toasts added by one click and by a double click on «Ləğv et» with a short reason (count before / after).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-v/dbl.mjs <app|proto> [width]
import { chromium } from '@playwright/test';
import { openSide, toasts, setVal, show } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const count = async (p) => (await toasts(p)).join(' ').split('Ləğv səbəbini').length - 1;
try {
  const { p, entry } = await openSide(browser, side, width);
  await entry(0).click();
  await p.waitForTimeout(500);
  const input = p.locator('input[placeholder^="məs. say səhv"]').last();
  const submit = p.getByRole('button', { name: /^Ləğv et$/ }).last();
  await setVal(input, 'ab');
  for (const [tag, act] of [
    ['single', () => submit.click()],
    ['double', () => submit.dblclick()],
    ['two clicks 600 ms apart', async () => { await submit.click(); await p.waitForTimeout(600); await submit.click(); }],
  ]) {
    const before = await count(p);
    await act();
    await p.waitForTimeout(200);
    show(`D ${tag}`, { before, after: await count(p) });
  }
  // How long a toast stays.
  let t = 0;
  while ((await count(p)) > 0 && t < 15000) { await p.waitForTimeout(250); t += 250; }
  show('D all toasts gone after ms', t);
} finally {
  await browser.close();
}
