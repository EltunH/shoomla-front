// S4 gate: trace of the wizard save (RB-12) and «Razıyam» (RB-13) over time: requests, busy, dialogs.
// Usage: node scripts/parity/s4-gate/land-wizard-trace.mjs [width]
import { launch, openApp, show, state, writes } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const page = await openApp(browser, { width, path: '/orchards/f1k1' });
await page.getByRole('button', { name: 'Redaktə', exact: true }).first().click();
const drawer = page.getByRole('dialog').first();
const next = async () => {
  await page.waitForFunction(
    () => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Növbəti' && !b.disabled),
    null,
    { timeout: 10000 },
  );
  await drawer.getByRole('button', { name: 'Növbəti' }).click();
  await page.waitForTimeout(500);
};
await next();
await drawer.getByLabel(/^Cərgə sayı/).fill('50');
await page.waitForTimeout(2500);
await next();
await next();
await page.waitForTimeout(2500);
await page.evaluate(() => (window.__writes = []));
const save = drawer.getByRole('button', { name: 'Yadda saxla' });
await save.dblclick();
for (let i = 0; i < 12; i += 1) {
  await page.waitForTimeout(500);
  const apply = page.getByRole('button', { name: 'Razıyam — tətbiq et və saxla' });
  show(`t+${(i + 1) * 500}`, {
    writes: await writes(page),
    save: await state(save),
    // Round 2 (G-7): the wizard «Geri» while the save runs.
    back: await state(drawer.getByRole('button', { name: 'Geri', exact: true })),
    dialogs: await page.getByRole('dialog').count(),
    apply: await apply.count(),
    toast: await page.locator('[data-sonner-toast]').allTextContents().catch(() => []),
  });
  if (await apply.count()) {
    await page.evaluate(() => (window.__writes = []));
    await apply.evaluate((el) => {
      el.click();
      el.click();
    });
    for (let j = 0; j < 8; j += 1) {
      await page.waitForTimeout(500);
      show(`apply t+${(j + 1) * 500}`, {
        writes: await writes(page),
        apply: await state(apply),
        cancel: await page.getByRole('button', { name: 'Geri qayıt — heç nə dəyişməsin' }).isDisabled().catch(() => 'gone'),
        dialogs: await page.getByRole('dialog').count(),
      });
    }
    break;
  }
}
await browser.close();
