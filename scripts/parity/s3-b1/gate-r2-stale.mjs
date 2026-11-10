// S3 B1 gate round 2, app side: the list read fails AFTER it once worked (the re-read after a save), so the dialog
// keeps a stale list. Does «Yaz» stay off (G-4 rule) and what does a second save on the same party get?
// Usage: node scripts/parity/s3-b1/gate-r2-stale.mjs [width]
import { chromium, openApp, dialogText, show, appToasts } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const css = (loc) => loc.first().evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor} ${c.cursor}${b.disabled ? ' disabled' : ''}`; });
const p = await openApp(browser, width);
await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click(); await p.waitForTimeout(500);
await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click(); await p.waitForTimeout(800);
const d = () => p.getByRole('dialog').last();
const yaz = d().getByRole('button', { name: 'Yaz', exact: true });
const amt = d().getByPlaceholder('məs. 1 250,50');
await d().getByRole('combobox').selectOption({ index: 1 });
await amt.fill('10'); await yaz.click(); await p.waitForTimeout(1000);
await p.evaluate(() => { window.__gate.failGet = 500; });
await d().getByRole('combobox').selectOption({ index: 2 });
await amt.fill('20'); await yaz.click(); await p.waitForTimeout(4000);
show('after 2nd save, re-read failed: dialog', await dialogText(p));
show('toasts', await appToasts(p));
await d().getByRole('combobox').selectOption({ index: 2 });
await amt.fill('5'); await p.waitForTimeout(200);
show('same party again: Yaz', await css(yaz));
show('same party again: lines', (await dialogText(p)).filter((x) => /artıq var|Məlumat|Yenidən/.test(x)));
if (!(await yaz.isDisabled())) {
  await yaz.click(); await p.waitForTimeout(1200);
  show('2nd save on the same party: toasts', await appToasts(p));
}
await p.context().close();
await browser.close();
