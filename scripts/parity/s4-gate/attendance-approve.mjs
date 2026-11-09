// S4 gate round 2 (G-3): RB-55 «Təsdiqlə» with a pending day. The Operator writes yesterday (a past day by a non-owner
// is PENDING in the mock), logs out in the same page (in-memory MSW db kept), the Sahib logs in and approves it with a
// real double click; then «Ləğv et», Escape and outside click are tried while the approve runs.
// Usage: node scripts/parity/s4-gate/attendance-approve.mjs [width] [fail]
import { failNext, launch, openApp, show, state, toasts, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const fail = process.argv[3] === 'fail';
const browser = await launch();
show('width / fail', [width, fail]);

const go = async (page, to) => {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await page.waitForTimeout(1000);
};
const yesterday = () => {
  const d = new Date(Date.now() - 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const openDialog = async (page) => {
  await go(page, '/field-work');
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();
  const dialog = page.getByRole('dialog', { name: 'Günlük davamiyyət' });
  await dialog.waitFor();
  await dialog.getByLabel('Gün').fill(yesterday());
  await page.waitForTimeout(1200);
  return dialog;
};

const page = await openApp(browser, { width, email: 'operator@shoomla.az' });
{
  const dialog = await openDialog(page);
  await dialog.getByRole('button', { name: 'Hamısını seç' }).click();
  await dialog.getByRole('button', { name: 'Saxla' }).click();
  await page.waitForTimeout(2600);
  show('operator save', { writes: await writes(page), toast: await toasts(page) });
}
// Log out and in as the Sahib in the same document.
const menu = page.getByRole('button', { name: 'Menyunu aç' });
if (await menu.isVisible().catch(() => false)) await menu.click();
await page.getByRole('button', { name: 'Çıxış' }).filter({ visible: true }).first().click();
await page.waitForTimeout(2600);
show('after logout url', page.url());
await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
await page.getByLabel('Parol').fill('demo1234');
await page.getByRole('button', { name: 'Daxil ol' }).click();
await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
await page.waitForTimeout(2600);
await resetWrites(page);
{
  const dialog = await openDialog(page);
  const approve = dialog.getByRole('button', { name: 'Təsdiqlə' });
  show('approve buttons', await approve.count());
  if (await approve.count()) {
    const cancel = dialog.getByRole('button', { name: 'Ləğv et' });
    if (fail) await failNext(page, '/approve$');
    const before = await state(approve);
    await approve.first().dblclick();
    await page.waitForTimeout(120);
    const during = await state(approve);
    const cancelDisabled = await cancel.isDisabled();
    const named = await page.getByRole('button', { name: 'Təsdiqlə', exact: true }).count();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
    const escapeKept = await dialog.isVisible().catch(() => false);
    await page.mouse.click(5, 5);
    await page.waitForTimeout(80);
    const outsideKept = await dialog.isVisible().catch(() => false);
    await page.waitForTimeout(2600);
    show('RB-55 approve', {
      before,
      during,
      named,
      cancelDisabled,
      escapeKept,
      outsideKept,
      writes: await writes(page),
      after: await state(approve),
      cancelAfter: await cancel.isDisabled().catch(() => 'gone'),
      dialogAfter: await dialog.isVisible().catch(() => false),
      toast: await toasts(page),
    });
  }
}
await browser.close();
