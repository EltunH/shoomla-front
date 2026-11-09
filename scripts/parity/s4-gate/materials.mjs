// S4 gate: materials (RB-14..RB-18). Purchase save (+ Enter), quick supplier (500, then ok, drawer close while it
// runs), bulk price, stocktake (+ Enter), transfer.
// Usage: node scripts/parity/s4-gate/materials.mjs [width] [cpu-throttle-rate]
import { failNext, launch, openApp, run, show, state, throttle, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const rate = Number(process.argv[3] ?? 1);
const browser = await launch();
show('width / cpu rate', [width, rate]);

const page = await openApp(browser, { width, path: '/materials' });
if (rate > 1) await throttle(page, rate);
const openPurchase = async () => {
  await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
  const drawer = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
  await drawer.waitFor();
  return drawer;
};
const pick = async (scope, label, option) => {
  await scope.getByLabel(new RegExp(`^${label}`)).click();
  await scope.getByRole('option', { name: option }).first().click();
};

// RB-18 quick supplier: a 500 first, then ok; then the drawer close while a quick add runs.
{
  const drawer = await openPurchase();
  const supplier = drawer.getByLabel(/^Təchizatçı/);
  await supplier.click();
  await supplier.fill('Gate Təchizat');
  const row = drawer.getByRole('button', { name: '+ «Gate Təchizat» — yeni təchizatçı kimi əlavə et' });
  await failNext(page, 'POST .*/parties$');
  await run('RB-18 quick 500', page, row, { mode: 'sync' });
  show('RB-18 picker after 500', await state(supplier));
  await failNext(page, null);
  await supplier.click();
  await supplier.fill('Gate Təchizat');
  await row.dblclick();
  await page.waitForTimeout(120);
  show('RB-18 picker during', await state(supplier));
  // Q74: may the drawer be left while the quick add runs?
  const cancel = drawer.getByRole('button', { name: 'Ləğv et' });
  show('RB-18 drawer cancel disabled during quick add', await cancel.isDisabled());
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  show('RB-18 drawer kept after Escape during quick add', await drawer.isVisible().catch(() => false));
  await page.waitForTimeout(2600);
  show('RB-18 writes', await writes(page));
  show('RB-18 picker after', await state(supplier).catch(() => 'gone'));
  await resetWrites(page);
  if (await drawer.isVisible().catch(() => false)) await cancel.click();
  await page.waitForTimeout(400);
}

// RB-17 purchase save: Enter twice in «Miqdar», then (if still open) a dblclick.
{
  const drawer = await openPurchase();
  await pick(drawer, 'Material', 'Topaz 100 EC');
  await drawer.getByLabel(/^Miqdar/).fill('10');
  await drawer.getByLabel(/^Alış qiyməti/).fill('48');
  await pick(drawer, 'Tapşırıq verən', 'Elşən Quliyev');
  await pick(drawer, 'Ödəyən', 'Rauf Hüseynov');
  const save = drawer.getByRole('button', { name: 'Yadda saxla' });
  await page.waitForFunction(
    () => [...document.querySelectorAll('[role=dialog] button')].some((b) => b.textContent.trim() === 'Yadda saxla' && !b.disabled),
    null,
    { timeout: 10000 },
  );
  await failNext(page, 'POST .*/purchases$');
  await run('RB-17 purchase 500', page, save, {
    mode: 'sync',
    cancel: drawer.getByRole('button', { name: 'Ləğv et' }),
    dialog: drawer,
    name: 'Yadda saxla',
  });
  await failNext(page, null);
  await run('RB-17 purchase Enter x2', page, drawer.getByLabel(/^Miqdar/), {
    mode: 'enter',
    cancel: drawer.getByRole('button', { name: 'Ləğv et' }),
    done: /Alış yazıldı/,
  });
  show('RB-17 drawer left', await drawer.isVisible().catch(() => false));
  if (await drawer.isVisible().catch(() => false)) {
    await page.waitForTimeout(3000);
    show('RB-17 drawer left +3s', await drawer.isVisible().catch(() => false));
    if (await drawer.isVisible().catch(() => false)) await drawer.getByRole('button', { name: 'Ləğv et' }).click();
    await page.waitForTimeout(300);
  }
}

// RB-16 bulk price.
{
  await page.getByRole('button', { name: 'Toplu qiymət ver' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Toplu qiymət — qiymətsiz qeydlər' });
  await dialog.getByRole('listitem').first().waitFor();
  await dialog.getByLabel(/— qiymət, ₼$/).first().fill('1,2');
  await run('RB-16 bulk price', page, dialog.getByRole('button', { name: 'Qiymətləri yadda saxla' }), {
    cancel: dialog.getByRole('button', { name: 'Bağla' }).filter({ hasText: 'Bağla' }),
    dialog,
    name: 'Qiymətləri yadda saxla',
  });
}

// RB-15 stocktake: Enter twice in «Fiziki sayım».
{
  const row = page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..');
  await row.getByRole('button', { name: 'Sayım' }).click();
  const dialog = page.getByRole('dialog', { name: /Topaz 100 EC — sayım/ });
  const counted = dialog.getByLabel(/^Fiziki sayım/);
  await counted.fill('7,5');
  await page.waitForFunction(
    () => [...document.querySelectorAll('[role=dialog] button[type=submit]')].some((b) => !b.disabled),
    null,
    { timeout: 10000 },
  );
  await run('RB-15 stocktake Enter x2', page, counted, {
    mode: 'enter',
    cancel: dialog.getByRole('button', { name: 'Ləğv et' }),
  });
  show('RB-15 dialog left', await dialog.isVisible().catch(() => false));
  if (await dialog.isVisible().catch(() => false)) {
    await dialog.getByRole('button', { name: 'Ləğv et' }).click();
    await page.waitForTimeout(300);
  }
}

// RB-14 transfer, busy-machine double click.
{
  const row = page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..');
  await row.getByRole('button', { name: 'Transfer' }).click();
  const dialog = page.getByRole('dialog').last();
  await dialog.getByLabel(/^Miqdar/).fill('1');
  await pick(dialog, 'İstəyən', 'Vasif Məmmədov');
  await pick(dialog, 'Təhvil verən', 'Elşən Quliyev');
  await page.waitForTimeout(2500);
  await run('RB-14 transfer', page, dialog.getByRole('button', { name: 'Transfer et' }), {
    mode: 'sync',
    cancel: dialog.getByRole('button', { name: /Ləğv et|İmtina/ }),
    dialog,
    name: 'Transfer et',
  });
}
await browser.close();
