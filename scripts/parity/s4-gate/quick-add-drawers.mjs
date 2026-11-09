// S4 gate round 2 (G-4): the quick add row of each finance drawer (RB-32 Məsrəf, RB-62 Gəlir, RB-63 lot seller;
// RB-31 Sərmayə is in finance.mjs, RB-18 in materials.mjs). Real double click on the add row, then the drawer's cancel,
// Escape and outside click while the POST runs; the new party must be picked after. `fail` answers the POST 500 first
// and checks the cancel and the picker come back.
// Usage: node scripts/parity/s4-gate/quick-add-drawers.mjs [width]
import { failNext, launch, openApp, show, state, toasts, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
show('width', width);

const cases = [
  { tag: 'RB-32 Məsrəf', tab: 'opex', action: 'Yeni məsrəf', title: 'Yeni məsrəf', picker: /^Tərəf/, cancel: 'Ləğv et' },
  { tag: 'RB-62 Gəlir', tab: 'income', action: 'Yeni gəlir', title: 'Yeni gəlir', picker: /^Müştəri/, cancel: 'Ləğv et' },
  {
    tag: 'RB-63 lot seller',
    tab: 'storage-lots',
    action: 'Yeni lot',
    title: 'Yeni saxlama lotu',
    picker: /^Satıcı/,
    cancel: 'İmtina',
    before: (drawer) => drawer.getByRole('button', { name: 'Alış (ticarət malı)' }).click(),
  },
];

for (const item of cases) {
  const page = await openApp(browser, { width, path: `/finance?tab=${item.tab}` });
  await page.getByRole('button', { name: item.action }).filter({ visible: true }).first().click();
  const drawer = page.getByRole('dialog', { name: item.title });
  await drawer.waitFor();
  if (item.before) await item.before(drawer);
  const picker = drawer.getByRole('combobox', { name: item.picker });
  const cancel = drawer.getByRole('button', { name: item.cancel, exact: true });

  for (const fail of [true, false]) {
    const name = fail ? 'Gate Xəta' : 'Gate Yeni';
    await picker.click();
    await picker.fill(name);
    const row = page.getByRole('button', { name: new RegExp(`^\\+ «${name}» — yeni`) });
    await row.waitFor({ timeout: 5000 });
    await failNext(page, fail ? 'POST /v1/parties$' : null);
    await resetWrites(page);
    await row.dblclick();
    await page.waitForTimeout(120);
    const during = { picker: await state(picker), cancelDisabled: await cancel.isDisabled() };
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
    const escapeKept = await drawer.isVisible().catch(() => false);
    await page.mouse.click(5, 5);
    await page.waitForTimeout(80);
    const outsideKept = await drawer.isVisible().catch(() => false);
    await page.waitForTimeout(2600);
    show(`${item.tag} quick add${fail ? ' 500' : ''}`, {
      during,
      escapeKept,
      outsideKept,
      writes: await writes(page),
      pickerAfter: await picker.inputValue().catch(() => 'gone'),
      pickerDisabledAfter: await picker.isDisabled().catch(() => 'gone'),
      cancelDisabledAfter: await cancel.isDisabled().catch(() => 'gone'),
      drawerAfter: await drawer.isVisible().catch(() => false),
      toast: await toasts(page),
    });
    await failNext(page, null);
  }
  // After the answer the drawer closes again as before.
  await cancel.click();
  await page.waitForTimeout(500);
  show(`${item.tag} cancel after the answer closes`, !(await drawer.isVisible().catch(() => false)));
  await page.context().close();
}
await browser.close();
