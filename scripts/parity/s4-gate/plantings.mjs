// S4 gate: plantings. RB-26 «Yığım bitdi» (busy, then «Bağla» / Escape / outside click while it runs), RB-21 loss
// (500, then Enter x2), RB-20 delete is covered by its own test (needs a replant first).
// Usage: node scripts/parity/s4-gate/plantings.mjs [width] [cpu-throttle-rate]
import { failNext, launch, openApp, run, show, state, throttle, toasts, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const rate = Number(process.argv[3] ?? 1);
const browser = await launch();
show('width / cpu rate', [width, rate]);

// RB-26 sort dialog.
{
  const page = await openApp(browser, { width, path: '/plantings' });
  if (rate > 1) await throttle(page, rate);
  await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
  const panel = page.getByRole('region', { name: 'Sezonlar' });
  await panel.getByRole('button', { name: /^Fuji(?![A-Za-zəƏ])/ }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Alma · Fuji' });
  await dialog.waitFor();
  const done = dialog.getByRole('button', { name: 'Yığım bitdi' });
  await run('RB-26 done (dblclick, then Escape / outside)', page, done, {
    cancel: dialog.getByRole('button', { name: 'Bağla' }).filter({ hasText: 'Bağla' }),
    dialog,
    name: 'Yığım bitdi',
  });
  // Reopen if it was closed, then the footer «Bağla» while the undo runs.
  if (!(await dialog.isVisible().catch(() => false))) {
    await panel.getByRole('button', { name: /^Fuji(?![A-Za-zəƏ])/ }).first().click();
    await dialog.waitFor();
  }
  const undo = dialog.getByRole('button', { name: /Geri al|Yığım bitdi/ });
  await resetWrites(page);
  await undo.dblclick();
  await page.waitForTimeout(120);
  const close = dialog.getByRole('button', { name: 'Bağla' }).filter({ hasText: 'Bağla' });
  show('RB-26 undo during', {
    button: await state(undo),
    closeDisabled: await close.isDisabled(),
    // Round 2 (G-1): the maya link leaves the dialog too.
    mayaLink: await state(dialog.getByRole('button', { name: /maya/i })),
  });
  await close.click({ timeout: 2000 }).catch((error) => show('RB-26 close click', String(error).slice(0, 80)));
  await page.waitForTimeout(80);
  show('RB-26 dialog after «Bağla» during the request', await dialog.isVisible().catch(() => false));
  await page.waitForTimeout(2600);
  show('RB-26 undo writes / toast after the close', { writes: await writes(page), toast: await toasts(page) });
  await page.context().close();
}

// RB-21 loss dialog.
{
  const page = await openApp(browser, { width, path: '/plantings?parcel=f1k1' });
  if (rate > 1) await throttle(page, rate);
  const panel = page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
  await panel.getByRole('button', { name: /Fuji/ }).first().click();
  await panel.getByRole('button', { name: 'İtki / köçür' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
  const qty = dialog.getByLabel(/İtən ağac sayı/);
  await qty.fill('10');
  await page.waitForTimeout(1500);
  await failNext(page, 'POST .*/losses$');
  await run('RB-21 loss 500', page, dialog.getByRole('button', { name: 'İtkini qeyd et' }), {
    mode: 'sync',
    cancel: dialog.getByRole('button', { name: 'İmtina' }),
    dialog,
    name: 'İtkini qeyd et',
  });
  await failNext(page, null);
  await run('RB-21 loss Enter x2', page, qty, { mode: 'enter', cancel: dialog.getByRole('button', { name: 'İmtina' }) });
  await page.waitForTimeout(1500);
  show('RB-21 dialog left', await dialog.isVisible().catch(() => false));
  await page.context().close();
}
await browser.close();
