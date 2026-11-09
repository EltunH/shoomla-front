// S4 gate: finance. RB-33 cash count (500, then ok), RB-34 / RB-35 initial capital (dblclick, Enter x2), RB-31 quick
// supplier in the Sərmayə drawer (drawer close while it runs), RB-49 kassa void, RB-52 Ziyan delete confirm.
// Usage: node scripts/parity/s4-gate/finance.mjs [width] [cpu-throttle-rate]
import { failNext, launch, openApp, run, show, state, throttle, toasts, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const rate = Number(process.argv[3] ?? 1);
const browser = await launch();
show('width / cpu rate', [width, rate]);
const go = async (page, path) => {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForTimeout(1500);
  await resetWrites(page);
};

const page = await openApp(browser, { width, path: '/finance?tab=cash' });
if (rate > 1) await throttle(page, rate);

// RB-33 cash count.
{
  await page.getByRole('button', { name: 'Kassanı say' }).first().click();
  const dialog = page.getByRole('dialog', { name: /^Kassa sayımı — / });
  await dialog.getByLabel(/^Sayılan məbləğ/).fill('12 500');
  await page.waitForTimeout(2500);
  const confirm = dialog.getByRole('button', { name: 'Sayımı qeyd et' });
  await failNext(page, 'POST .*/cash-counts$');
  await run('RB-33 count 500', page, confirm, {
    mode: 'sync',
    cancel: dialog.getByRole('button', { name: 'İmtina' }),
    dialog,
    name: 'Sayımı qeyd et',
  });
  await failNext(page, null);
  await run('RB-33 count ok', page, confirm, {
    // Round 2: the success waits for the preview refetch, which the wrapper also holds 1.5 s.
    waitMs: 5000,
    cancel: dialog.getByRole('button', { name: 'İmtina' }),
    dialog,
    name: 'Sayımı qeyd et',
  });
}

// RB-49 kassa void of the first «əməliyyatını ləğv et» row.
{
  const opener = page.getByRole('button', { name: / əməliyyatını ləğv et$/ }).first();
  show('RB-49 opener', await opener.count());
  if (await opener.count()) {
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Maliyyə qeydini ləğv et?' });
    await dialog.getByLabel('Ləğv səbəbi').fill('səhv yazılıb');
    await page.waitForTimeout(2000);
    await run('RB-49 void', page, dialog.getByRole('button', { name: 'Ləğv et' }).filter({ hasText: 'Ləğv et' }), {
      mode: 'sync',
      cancel: dialog.getByRole('button', { name: 'İmtina' }),
      dialog,
      name: 'Ləğv et',
    });
  }
}

// RB-34 / RB-35 initial capital.
{
  await go(page, '/finance?tab=capex');
  const edit = page.getByRole('button', { name: 'Dəyiş' }).filter({ visible: true });
  show('RB-34 edit buttons', await edit.count());
  await edit.last().click();
  const input = page.getByRole('textbox', { name: 'İlkin sərmayə' }).filter({ visible: true }).first();
  await input.fill('1500');
  const save = page.getByRole('button', { name: 'Saxla', exact: true }).filter({ visible: true }).first();
  await run('RB-34 capital dblclick', page, save, {
    cancel: page.getByRole('button', { name: 'Ləğv', exact: true }).filter({ visible: true }),
    name: 'Saxla',
  });
  await edit.last().click();
  await input.fill('1600');
  await run('RB-35 capital Enter x2', page, input, { mode: 'enter' });
}

// RB-31 quick supplier in the Sərmayə drawer, then the drawer close while it runs.
{
  await page.getByRole('button', { name: 'Sərmayə əlavə et' }).first().click();
  const drawer = page.getByRole('dialog', { name: 'Yeni sərmayə' });
  const party = drawer.getByRole('combobox', { name: /^Tərəf/ });
  await party.click();
  await party.fill('Gate Təchizat');
  const row = drawer.getByRole('button', { name: '+ «Gate Təchizat» — yeni təchizatçı kimi əlavə et' });
  await resetWrites(page);
  await row.evaluate((el) => {
    el.click();
    el.click();
  });
  await page.waitForTimeout(120);
  show('RB-31 picker during', await state(party));
  const cancel = drawer.getByRole('button', { name: 'Ləğv et' });
  show('RB-31 drawer cancel disabled during quick add', await cancel.isDisabled());
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  show('RB-31 drawer kept after Escape during quick add', await drawer.isVisible().catch(() => false));
  await page.waitForTimeout(2600);
  show('RB-31 writes / toast', { writes: await writes(page), toast: await toasts(page) });
  if (await drawer.isVisible().catch(() => false)) await cancel.click();
  await page.waitForTimeout(400);
}

// RB-52 Ziyan delete confirm.
{
  await go(page, '/finance?tab=write-offs');
  const opener = page.getByRole('button', { name: / — sil$/ }).first();
  show('RB-52 opener', await opener.count());
  if (await opener.count()) {
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Silinsin?' });
    await run('RB-52 delete', page, dialog.getByRole('button', { name: 'Sil', exact: true }), {
      mode: 'sync',
      cancel: dialog.getByRole('button', { name: 'Ləğv et' }),
      dialog,
      name: 'Sil',
    });
  }
}
await browser.close();
