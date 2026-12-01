// Gate BG4 r1, bw8g G2-17: «3.6.5-driver» on entries[0].driverId with a machine picked (the «Sürücü» field shown).
// Usage: node scripts/parity/gates/bg4/bw8g/s-driver.mjs [width]
import { chromium, err, go, lines, openStubbed, pickFarm, setRules, show, takeLog, toasts, wait } from './lib.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await openStubbed(browser, '/field-work', width);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
const drawer = () => page.getByRole('dialog', { name: 'Yeni əməliyyat' });
await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).click();
await drawer().waitFor(); await wait(page, 1500);
await drawer().getByLabel(/Texnika \(özügedən\)/).selectOption('mc-f1-mtz82');
await wait(page, 600);
const box = drawer().getByRole('combobox', { name: 'iş növü seçin', exact: true }).last();
await box.click(); await wait(page, 300);
await box.locator('xpath=..').getByRole('option', { name: 'Ot biçini', exact: true }).click();
const before = lines(await drawer().innerText());
await setRules(page, [{ method: 'POST', path: '^/v1/work-entries$', status: 422, body: err('VALIDATION', 'drv', '3.6.5-driver', { field: 'entries[0].driverId' }), times: 1 }]);
await takeLog(page);
await drawer().getByRole('button', { name: 'Yadda saxla', exact: true }).click();
await wait(page, 1800);
const post = (await takeLog(page)).find((c) => c.method === 'POST' && c.path === '/v1/work-entries');
show('driver body line', post?.body?.entries?.[0]);
show('driver toasts', await toasts(page));
show('driver new texts', lines(await drawer().innerText()).filter((l) => !before.includes(l)));
show('driver invalid', await drawer().evaluate((r) => [...r.querySelectorAll('[aria-invalid=true]')].map((n) => n.getAttribute('aria-label') || n.id)));
await browser.close();
