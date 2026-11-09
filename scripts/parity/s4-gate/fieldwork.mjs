// S4 gate: field-work. RB-56 cancel (500, then ok), RB-58 water save and RB-59 PHI resolve with the entry detail
// dialog closed while they run, RB-55 approve (if the seed has a pending day) with the dialog closed while it runs.
// Usage: node scripts/parity/s4-gate/fieldwork.mjs [width] [cpu-throttle-rate]
import { failNext, launch, openApp, run, show, state, throttle, toasts, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const rate = Number(process.argv[3] ?? 1);
const browser = await launch();
show('width / cpu rate', [width, rate]);

const page = await openApp(browser, { width, path: '/field-work' });
if (rate > 1) await throttle(page, rate);
await page.getByText('Sİ-011').first().waitFor();

// RB-56 cancel.
{
  await page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Səhər planını ləğv et?' });
  await dialog.getByLabel(/^Ləğv səbəbi/).fill('Yağış yağdı');
  const submit = dialog.getByRole('button', { name: 'Ləğv et' }).filter({ hasText: 'Ləğv et' });
  await failNext(page, '/cancel$');
  await run('RB-56 cancel 500', page, submit, {
    mode: 'sync',
    cancel: dialog.getByRole('button', { name: 'İmtina' }),
    dialog,
    name: 'Ləğv et',
  });
  await failNext(page, null);
  await run('RB-56 cancel Enter x2', page, dialog.getByLabel(/^Ləğv səbəbi/), {
    mode: 'enter',
    cancel: dialog.getByRole('button', { name: 'İmtina' }),
  });
  await page.waitForTimeout(1500);
  show('RB-56 dialog left', await dialog.isVisible().catch(() => false));
}

// RB-58 water: the detail dialog's «Bağla» / Escape while the PUT runs.
{
  await page.getByRole('button', { name: 'Sİ-018 — ətraflı bax' }).first().click();
  const detail = page.getByRole('dialog', { name: /Sİ-018/ });
  await detail.getByRole('button', { name: 'Su faktını yaz' }).click();
  await page.waitForTimeout(1500);
  await detail.getByLabel('Neçə saat').fill('3');
  const save = detail.getByRole('button', { name: 'Yadda saxla' });
  await resetWrites(page);
  await save.dblclick();
  await page.waitForTimeout(120);
  const close = detail.getByRole('button', { name: 'Bağla' }).filter({ hasText: 'Bağla' });
  show('RB-58 during', { save: await state(save), detailCloseDisabled: await close.isDisabled().catch(() => 'gone') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  show('RB-58 detail kept after Escape during the PUT', await detail.isVisible().catch(() => false));
  await page.waitForTimeout(2600);
  show('RB-58 writes / toast', { writes: await writes(page), toast: await toasts(page) });
  if (await detail.isVisible().catch(() => false)) await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}

// RB-59 PHI resolve: the same, through the PHI filter.
{
  await page.getByRole('combobox', { name: 'Bütün statuslar' }).selectOption('PHI');
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'PHI', exact: true }).first().click();
  const detail = page.getByRole('dialog', { name: /Sİ-/ });
  await detail.getByRole('button', { name: 'Partiya həll edildi' }).click();
  await detail.getByLabel('Həll səbəbi').fill('Partiya ayrıca satıldı');
  const confirm = detail.getByRole('button', { name: 'Təsdiq et' });
  await resetWrites(page);
  await confirm.dblclick();
  await page.waitForTimeout(120);
  show('RB-59 during', { confirm: await state(confirm) });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  show('RB-59 detail kept after Escape during the PUT', await detail.isVisible().catch(() => false));
  await page.waitForTimeout(2600);
  show('RB-59 writes / toast', { writes: await writes(page), toast: await toasts(page) });
  if (await detail.isVisible().catch(() => false)) await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}

// RB-55 approve: a pending day of the seed, if any.
{
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();
  const dialog = page.getByRole('dialog', { name: 'Günlük davamiyyət' });
  await dialog.waitFor();
  await page.waitForTimeout(1200);
  const approve = dialog.getByRole('button', { name: 'Təsdiqlə' });
  show('RB-55 approve buttons', await approve.count());
  if (await approve.count()) {
    await resetWrites(page);
    await approve.first().dblclick();
    await page.waitForTimeout(120);
    show('RB-55 during', {
      approve: await state(approve),
      cancelDisabled: await dialog.getByRole('button', { name: 'Ləğv et' }).isDisabled(),
    });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    show('RB-55 dialog kept after Escape during the approve', await dialog.isVisible().catch(() => false));
    await page.waitForTimeout(2600);
    show('RB-55 writes / toast', { writes: await writes(page), toast: await toasts(page) });
  }
}
await browser.close();
