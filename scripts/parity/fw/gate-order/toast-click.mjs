// Gate FW check order round 1, app side: does clicking the lock toast (to close it, P:7546 `_toastClose`) close the plan
// drawer? Lock f1 = 2026-10-31, date 2026-10-25, «Budama», save, then click the toast like a user.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-order/toast-click.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await p.goto('http://localhost:5173/field-work');
  await p.getByLabel('E-poçt').waitFor();
  await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/fixtures.ts'));
    (await import(url)).FARM_SETTINGS.f1.lockDate = '2026-10-31';
  });
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  const dialog = () => p.getByRole('dialog', { name: 'Yeni əməliyyat' });
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await dialog().waitFor();
  await p.waitForTimeout(1000);
  await dialog().getByLabel('Tarix', { exact: false }).first().fill('2026-10-25');
  await dialog().getByRole('combobox', { name: 'iş növü seçin' }).click();
  await p.getByRole('option', { name: 'Budama', exact: true }).first().click();
  await dialog().getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(700);
  const t = p.locator('[data-toaster] [role="alert"]').first();
  const box = await t.boundingBox();
  show('toast box', box);
  show(
    'element at toast centre',
    await p.evaluate(({ x, y }) => {
      const e = document.elementFromPoint(x, y);
      return `${e?.tagName} ${e?.className?.toString().slice(0, 60)} inToaster=${Boolean(e?.closest('[data-toaster]'))} pe=${getComputedStyle(e).pointerEvents}`;
    }, { x: box.x + box.width / 2, y: box.y + box.height / 2 }),
  );
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(400);
  show('after pointerdown on the toast: drawer open', await dialog().count());
  await p.mouse.up();
  await p.waitForTimeout(800);
  show('after a click on the toast: drawer open', await dialog().count());
  show('toasts left', await p.locator('[data-toaster] [role="alert"]').count());
  if (await dialog().count()) show('date kept', await dialog().getByLabel('Tarix', { exact: false }).first().inputValue());
} finally {
  await browser.close();
}
