// S3 B1 gate: the app dialog when the list read fails (GET opening-balances → 500) after one opening exists: what
// the card shows and whether the duplicate rule still shows. Usage: node scripts/parity/s3-b1/gate-app-listfail.mjs
import { chromium, openApp, dialogText, show, appToasts } from './gate-lib.mjs';

const browser = await chromium.launch();
const p = await openApp(browser, 1280);
await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
await p.waitForTimeout(500);
const open = async () => { await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click(); await p.waitForTimeout(800); };
const d = () => p.getByRole('dialog').last();
await open();
await d().getByRole('combobox').selectOption({ index: 1 });
await d().getByPlaceholder('məs. 1 250,50').fill('10');
await d().getByRole('button', { name: 'Yaz', exact: true }).click();
await p.waitForTimeout(900);
await d().getByRole('button', { name: 'Bağla', exact: true }).last().click();
await p.waitForTimeout(400);
// Fail every later list read; drop the cached list so the dialog reads again.
await p.evaluate(() => { window.__gate.failGet = 500; });
await p.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
await p.waitForTimeout(400);
await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
await p.waitForTimeout(400);
await p.reload();
await p.waitForTimeout(1500);
await p.evaluate(() => { window.__gate.failGet = 500; });
show('note', 'after a reload the mock DB is fresh; the saved row is gone, so this reads the failed-read state only');
await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
await p.waitForTimeout(500);
await open();
await p.waitForTimeout(3000);
show('failed list read: dialog', await dialogText(p));
show('failed list read: toasts', await appToasts(p));
await browser.close();
