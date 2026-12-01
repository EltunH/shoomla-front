// Gate BG4 r1 bw8g: debug of the 3.6.5-N2 staffIds[i] refusal on a plan without staff (drawer state after it).
import { alertsIn, chromium, clearToasts, err, go, lines, openStubbed, pickFarm, setRules, show, takeLog, toasts, wait } from './lib.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await openStubbed(browser, '/field-work', width);
page.__perr = [];
page.on('pageerror', (e) => page.__perr.push(String(e).slice(0, 300)));
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
const drawer = () => page.getByRole('dialog', { name: 'Yeni əməliyyat' });
await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).click();
await drawer().waitFor(); await wait(page, 1500);
const box = drawer().getByRole('combobox', { name: 'iş növü seçin', exact: true }).last();
await box.click(); await wait(page, 300);
await box.locator('xpath=..').getByRole('option', { name: 'Budama', exact: true }).click();
for (const field of ['businessDate', 'workers', 'staffIds[1]', 'staffIds[0]']) {
  const det = field === 'workers' ? { field, categoryId: 'wc-f1-hemyeli', planned: 6, came: 4 } : { field };
  await setRules(page, [{ method: 'POST', path: '^/v1/work-entries$', status: 422, body: err('VALIDATION', 'staff', '3.6.5-N2', det), times: 1 }]);
  await takeLog(page); await clearToasts(page);
  await drawer().getByRole('button', { name: 'Yadda saxla', exact: true }).click();
  await wait(page, 2000);
  show(`${field} log`, (await takeLog(page)).map((c) => `${c.method} ${c.path}`));
  show(`${field} toasts`, await toasts(page));
  show(`${field} alertdialogs`, await page.locator('[role=alertdialog],[role=dialog]').evaluateAll((ds) => ds.map((d) => d.getAttribute('role') + ':' + (d.getAttribute('aria-label') || d.innerText.slice(0, 120)))));
  show(`${field} dialogs`, await page.getByRole('dialog').evaluateAll((ds) => ds.map((d) => d.getAttribute('aria-label') || d.querySelector('h2')?.innerText)));
  show(`${field} drawer`, await drawer().isVisible().catch(() => false));
  if (await drawer().isVisible().catch(() => false)) show(`${field} text`, lines(await drawer().innerText()).slice(-8));
  show(`${field} body`, lines(await page.locator('body').innerText()).slice(0, 12));
  show(`${field} pageerrors`, page.__perr);
  show(`${field} url`, page.url());
  await page.screenshot({ path: `scripts/parity/gates/bg4/bw8g/out/dbg-n2-${field.replace(/\W/g, '')}.png` });
}

show('console', page.__bad);
await browser.close();
