// S4 gate: stocktake (RB-15) Enter x2 and transfer (RB-14) busy-machine double click.
// Usage: node scripts/parity/s4-gate/materials-stocktake.mjs [width]
import { launch, openApp, run, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const page = await openApp(browser, { width, path: '/materials' });
const rowOf = (name) => page.getByRole('button', { name: new RegExp(`^${name}`) }).first().locator('..');
await rowOf('Topaz 100 EC').getByRole('button', { name: 'Sayım' }).click();
const dialog = page.getByRole('dialog', { name: /Topaz 100 EC — sayım/ });
const counted = dialog.getByLabel(/^Fiziki sayım/);
await counted.fill('7,5');
await page.waitForTimeout(3500);
const save = dialog.getByRole('button', { name: 'Yadda saxla' });
show('RB-15 dialog text', (await dialog.innerText()).replace(/\s+/g, ' ').slice(0, 300));
show('RB-15 save disabled before', await save.isDisabled());
await run('RB-15 stocktake Enter x2', page, counted, { mode: 'enter', cancel: dialog.getByRole('button', { name: 'İmtina' }), dialog });
show('RB-15 dialog left', await dialog.isVisible().catch(() => false));
if (await dialog.isVisible().catch(() => false)) await page.keyboard.press('Escape');
await page.waitForTimeout(500);

await rowOf('Topaz 100 EC').getByRole('button', { name: 'Transfer' }).click();
const tr = page.getByRole('dialog', { name: /Anbarlararası transfer — Topaz 100 EC/ });
await tr.getByLabel(/^Miqdar/).fill('1');
for (const [label, option] of [['İstəyən', 'Vasif Məmmədov'], ['Təhvil verən', 'Elşən Quliyev']]) {
  await tr.getByLabel(new RegExp(`^${label}`)).click();
  await tr.getByRole('option', { name: option }).first().click();
}
await page.waitForTimeout(3500);
await run('RB-14 transfer', page, tr.getByRole('button', { name: 'Transfer et' }), {
  mode: 'sync',
  cancel: tr.getByRole('button', { name: 'İmtina' }),
  dialog: tr,
  name: 'Transfer et',
});
await browser.close();
