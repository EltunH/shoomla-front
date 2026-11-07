// Gate A3-PR V: roles. App: trash icons per demo login on Alma «1-ci kvartal» › Tarixçə, and a Menecer void.
// Prototype: QA view roles on the QA-SEZON Armud row 5 entry: icon, void with a valid reason, toast.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-v/roles.mjs
import { chromium } from '@playwright/test';
import { measure, openSide, setVal, show, toasts, TRASH } from './lib.mjs';

const browser = await chromium.launch();
try {
  for (const email of ['menecer@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
    const { p, entry } = await openSide(browser, 'app', 1280, email);
    await p.waitForTimeout(500);
    const n = await p.locator(`button[title="${TRASH}"]`).count();
    show(`A ${email}`, { url: p.url().replace('http://localhost:5173', ''), trash: n, lossLines: await p.getByText(/ağac · /).count() });
    if (email.startsWith('menecer') && n) {
      await entry(0).click();
      await p.waitForTimeout(500);
      await setVal(p.locator('input[placeholder^="məs. say səhv"]'), 'say səhv yazılıb');
      await p.getByRole('button', { name: /^Ləğv et$/ }).click();
      await p.waitForTimeout(1000);
      show('A menecer void', { toasts: await toasts(p), open: Boolean(await measure(p)), trash: await p.locator(`button[title="${TRASH}"]`).count() });
    }
    await p.context().close();
  }
  for (const email of ['qa-baxis@qa.az', 'qa-aqronom@qa.az', 'qa-muhasib@qa.az']) {
    let side;
    try {
      side = await openSide(browser, 'proto', 1280, email);
    } catch (e) {
      show(`P ${email}`, `could not reach the row detail: ${e.message.split('\n')[0]}`);
      continue;
    }
    const { p, entry } = side;
    const n = await entry(0).count();
    show(`P ${email} trash`, n);
    if (n) {
      await entry(0).click();
      await p.waitForTimeout(400);
      await setVal(p.locator('input[placeholder^="məs. say səhv"]'), 'say səhv yazılıb');
      await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
      await p.waitForTimeout(500);
      show(`P ${email} void`, { toasts: await toasts(p), open: Boolean(await measure(p)), trash: await entry(0).count() });
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
