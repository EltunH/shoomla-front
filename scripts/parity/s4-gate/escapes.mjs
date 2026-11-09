// S4 gate: ways out of a dialog while its request runs (Q74 default a). RB-6 edit: the footer «Sil» and the header
// X during the PATCH; RB-16 bulk price: the header X during the POST.
// Usage: node scripts/parity/s4-gate/escapes.mjs [width]
import { launch, openApp, show, state, toasts, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();

{
  const page = await openApp(browser, { width, path: '/registry/customers' });
  await page.getByRole('button', { name: 'Fermer Kooperativi' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Redaktə et' }).click();
  const form = page.getByRole('dialog').last();
  const save = form.getByRole('button', { name: 'Yadda saxla' });
  const del = form.getByRole('button', { name: 'Sil' });
  const x = form.getByRole('button', { name: 'Bağla' });
  await resetWrites(page);
  await save.click();
  await page.waitForTimeout(120);
  show('RB-6 edit during', {
    save: await state(save),
    footerSil: await state(del),
    headerX: await state(x),
  });
  await del.click({ timeout: 2000 }).catch((error) => show('Sil click', String(error).slice(0, 80)));
  await page.waitForTimeout(200);
  const dialogs = await page.getByRole('dialog').evaluateAll((all) =>
    all.map((el) => el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent),
  );
  show('RB-6 dialogs after «Sil» during the PATCH', dialogs);
  await page.waitForTimeout(2600);
  show('RB-6 writes / toast', { writes: await writes(page), toast: await toasts(page) });
  await page.context().close();
}

{
  const page = await openApp(browser, { width, path: '/materials' });
  await page.getByRole('button', { name: 'Toplu qiymət ver' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Toplu qiymət — qiymətsiz qeydlər' });
  await dialog.getByLabel(/— qiymət, ₼$/).first().fill('1,2');
  const save = dialog.getByRole('button', { name: 'Qiymətləri yadda saxla' });
  const x = dialog.getByRole('button', { name: 'Bağla' }).filter({ hasNotText: 'Bağla' });
  await save.click();
  await page.waitForTimeout(120);
  show('RB-16 during', { save: await state(save), headerX: await state(x) });
  await x.click({ timeout: 2000 }).catch(() => undefined);
  await page.waitForTimeout(100);
  show('RB-16 dialog kept after X during the POST', await dialog.isVisible().catch(() => false));
  await page.context().close();
}
await browser.close();
