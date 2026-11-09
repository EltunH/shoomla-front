// S4 gate: registry (RB-6..RB-9): dblclick, busy-machine double click, Enter x2, a 500, Escape / outside click.
// Usage: node scripts/parity/s4-gate/registry.mjs [width] [cpu-throttle-rate]
import { failNext, launch, openApp, run, show, throttle } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const rate = Number(process.argv[3] ?? 1);
const browser = await launch();
show('width / cpu rate', [width, rate]);

const page = await openApp(browser, { width, path: '/registry/customers' });
if (rate > 1) await throttle(page, rate);
await page.getByRole('button', { name: 'Yeni müştəri' }).first().click();
let dialog = page.getByRole('dialog');
await dialog.getByLabel(/^Ad/).fill('Gate Bir MMC');
// Error path first: a 500 on create; one request, the dialog kept, the button usable again.
await failNext(page, 'POST .*/parties$');
await run('RB-6 create 500', page, dialog.getByRole('button', { name: 'Əlavə et' }), {
  mode: 'sync',
  cancel: dialog.getByRole('button', { name: 'Ləğv et' }),
  dialog,
  name: 'Əlavə et',
});
await failNext(page, null);
// Enter twice in the name input (real key presses).
await run('RB-6 create Enter x2', page, dialog.getByLabel(/^Ad/), { mode: 'enter', done: /Gate Bir MMC/ });
show('RB-6 rows named Gate Bir MMC', await page.getByRole('button', { name: 'Gate Bir MMC' }).count());

// A second party by a real dblclick.
await page.getByRole('button', { name: 'Yeni müştəri' }).first().click();
dialog = page.getByRole('dialog');
await dialog.getByLabel(/^Ad/).fill('Gate İki MMC');
await run('RB-6 create dblclick', page, dialog.getByRole('button', { name: 'Əlavə et' }), {
  cancel: dialog.getByRole('button', { name: 'Ləğv et' }),
  dialog,
  name: 'Əlavə et',
});
show('RB-6 rows named Gate İki MMC', await page.getByRole('button', { name: 'Gate İki MMC' }).count());

// RB-6 edit with a real dblclick; «Sil» in the same footer while the save runs.
await page.getByRole('button', { name: 'Fermer Kooperativi' }).first().click();
const detail = page.getByRole('dialog');
await detail.getByRole('button', { name: 'Redaktə et' }).click();
dialog = page.getByRole('dialog').last();
const del = dialog.getByRole('button', { name: 'Sil' });
show('RB-6 edit footer Sil present', await del.count());
await run('RB-6 edit', page, dialog.getByRole('button', { name: 'Yadda saxla' }), {
  cancel: dialog.getByRole('button', { name: 'Ləğv et' }),
  dialog,
  name: 'Yadda saxla',
});
// Escape out of whatever is open.
for (let i = 0; i < 3; i += 1) await page.keyboard.press('Escape');
await page.waitForTimeout(300);

// RB-8 switch (Fermer Kooperativi inactive in the seed), busy-machine double click.
await run('RB-8 switch', page, page.getByRole('switch', { name: /Fermer Kooperativi/ }).first(), { mode: 'sync' });
// RB-9 deactivate confirm, a 500 then ok.
await page.getByRole('switch', { name: /Bakı Marketləri ASC/ }).first().click();
let ask = page.getByRole('dialog');
await failNext(page, 'PATCH');
await run('RB-9 confirm 500', page, ask.getByRole('button', { name: 'Deaktiv et' }), {
  mode: 'sync',
  cancel: ask.getByRole('button', { name: 'Ləğv et' }),
  dialog: ask,
  name: 'Deaktiv et',
});
await failNext(page, null);
await run('RB-9 confirm ok', page, ask.getByRole('button', { name: 'Deaktiv et' }), {
  cancel: ask.getByRole('button', { name: 'Ləğv et' }),
  dialog: ask,
  name: 'Deaktiv et',
});

// RB-7 delete confirm.
await page.getByRole('button', { name: 'Gate Bir MMC' }).first().click();
await page.getByRole('dialog').getByRole('button', { name: 'Sil' }).click();
ask = page.getByRole('dialog').last();
await run('RB-7 delete', page, ask.getByRole('button', { name: 'Sil' }), {
  mode: 'sync',
  cancel: ask.getByRole('button', { name: 'Ləğv et' }),
  dialog: ask,
  name: 'Sil',
});
await page.context().close();
await browser.close();
