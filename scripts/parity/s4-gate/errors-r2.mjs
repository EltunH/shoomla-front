// S4 gate round 2: the error path of controls whose dialog lock changed in 3c362d0. Each write answers 500 after the
// 1.5 s hold; the button and the dialog's ways out must come back, and one request only.
// RB-58 water (detail «Bağla», G-2), RB-26 «Yığım bitdi» («Bağla» + maya link, G-1), RB-6 edit («Sil», G-5).
// Usage: node scripts/parity/s4-gate/errors-r2.mjs [width]
import { failNext, launch, openApp, show, state, toasts, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
show('width', width);

const after = async (page, controls) => {
  await page.waitForTimeout(2600);
  const out = { writes: await writes(page), toast: await toasts(page) };
  for (const [key, locator] of Object.entries(controls)) out[key] = await state(locator);
  return out;
};

// RB-58 water.
{
  const page = await openApp(browser, { width, path: '/field-work' });
  await page.getByText('Sİ-018').first().waitFor();
  await page.getByRole('button', { name: 'Sİ-018 — ətraflı bax' }).first().click();
  const detail = page.getByRole('dialog', { name: /Sİ-018/ });
  await detail.getByRole('button', { name: 'Su faktını yaz' }).click();
  await page.waitForTimeout(1500);
  await detail.getByLabel('Neçə saat').fill('3');
  const save = detail.getByRole('button', { name: 'Yadda saxla' });
  const close = detail.getByRole('button', { name: 'Bağla' }).filter({ hasText: 'Bağla' });
  await failNext(page, '/water$');
  await resetWrites(page);
  await save.dblclick();
  await page.waitForTimeout(120);
  const during = { save: await state(save), close: await state(close) };
  show('RB-58 500', { during, ...(await after(page, { save, close })) });
  await page.context().close();
}

// RB-26 «Yığım bitdi».
{
  const page = await openApp(browser, { width, path: '/plantings' });
  await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
  const panel = page.getByRole('region', { name: 'Sezonlar' });
  await panel.getByRole('button', { name: /^Fuji(?![A-Za-zəƏ])/ }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Alma · Fuji' });
  await dialog.waitFor();
  const done = dialog.getByRole('button', { name: 'Yığım bitdi' });
  const close = dialog.getByRole('button', { name: 'Bağla' }).filter({ hasText: 'Bağla' });
  const maya = dialog.getByRole('button', { name: /maya/i });
  await failNext(page, '/done$');
  await resetWrites(page);
  await done.dblclick();
  await page.waitForTimeout(120);
  const during = { done: await state(done), close: await state(close), maya: await state(maya) };
  show('RB-26 500', { during, ...(await after(page, { done, close, maya })) });
  await page.context().close();
}

// RB-6 edit.
{
  const page = await openApp(browser, { width, path: '/registry/customers' });
  await page.getByRole('button', { name: 'Fermer Kooperativi' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Redaktə et' }).click();
  const form = page.getByRole('dialog').last();
  const save = form.getByRole('button', { name: 'Yadda saxla' });
  const del = form.getByRole('button', { name: 'Sil' });
  const cancel = form.getByRole('button', { name: 'Ləğv et' });
  await failNext(page, 'PATCH /v1/parties/');
  await resetWrites(page);
  await save.dblclick();
  await page.waitForTimeout(120);
  const during = { save: await state(save), del: await state(del), cancel: await state(cancel) };
  show('RB-6 edit 500', { during, ...(await after(page, { save, del, cancel })) });
  await page.context().close();
}
await browser.close();
