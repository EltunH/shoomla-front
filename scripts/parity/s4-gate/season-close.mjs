// S4 gate round 2 (G-6): RB-19 «Sezonu bağla» on «Quba Bağı · Alma» (its checks carry «İlk qeydi aç» links). Real
// double click, then the links, «Ləğv», Escape and outside click while the close runs; one POST and «Sezon bağlandı».
// Usage: node scripts/parity/s4-gate/season-close.mjs [width]
import { launch, openApp, show, state, toasts, writes, resetWrites } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
show('width', width);
const page = await openApp(browser, { width, path: '/plantings' });
await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
const panel = page.getByRole('region', { name: 'Sezonlar' });
await panel.getByRole('button', { name: 'Sezonu bağla' }).first().click();
const dialog = page.getByRole('dialog', { name: 'Quba Bağı · Alma — sezonu bağla' });
await dialog.waitFor();
await page.waitForTimeout(2000);
const links = dialog.getByRole('button', { name: 'İlk qeydi aç' });
show('work links', await links.count());
await dialog.getByLabel(/^Səbəb/).fill('abc');
await page.waitForTimeout(1500);
const submit = dialog.getByRole('button', { name: 'Sezonu bağla' });
await resetWrites(page);
await submit.dblclick();
await page.waitForTimeout(120);
const during = {
  submit: await state(submit),
  links: await links.evaluateAll((all) => all.map((el) => el.disabled)),
  cancel: await state(dialog.getByRole('button', { name: 'Ləğv', exact: true })),
};
if (await links.count()) await links.first().click({ timeout: 300 }).catch(() => undefined);
await page.waitForTimeout(80);
const afterLink = await dialog.isVisible().catch(() => false);
await page.keyboard.press('Escape');
await page.waitForTimeout(80);
const escapeKept = await dialog.isVisible().catch(() => false);
await page.waitForTimeout(3000);
show('RB-19 close', {
  during,
  keptAfterLinkClick: afterLink,
  escapeKept,
  writes: await writes(page),
  dialogAfter: await dialog.isVisible().catch(() => false),
  otherDialogs: await page.getByRole('dialog').count(),
  toast: await toasts(page),
});
await browser.close();
