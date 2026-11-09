// S3 B1 gate: a control that reads the opening — «Ödəniş al» on a party whose only debt is an IN opening dated
// 01.08.2026 (P:9198: the payment date may not be before the opening date). Reads the payment modal's amount and the
// date input min / value on both sides, then tries a date before the opening.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b1/gate-paymin.mjs [width]
import { openFin, modal, show } from '../fin-a/lib.mjs';
import { chromium, openApp, dialogText } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

// Prototype.
const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click(); await p.waitForTimeout(500);
await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click(); await p.waitForTimeout(400);
await p.locator('select').last().selectOption({ label: 'Fermer dostu' });
await p.locator('input[placeholder="məs. 1 250,50"]').fill('1 000');
await p.locator('input[type="date"]').last().fill('2026-08-01');
await p.getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(400);
await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(500);
await p.locator('main .agri-row', { hasText: 'Fermer dostu' }).first().getByRole('button', { name: 'Ödəniş al' }).click(); await p.waitForTimeout(500);
const pd = p.locator('input[type="date"]:visible').last();
show('proto pay modal', { text: (await modal(p))?.text.slice(0, 6), min: await pd.getAttribute('min'), value: await pd.inputValue() });
await pd.fill('2026-07-15'); await p.waitForTimeout(250);
show('proto pay date 15.07.2026', (await modal(p))?.text.filter((x) => /tarix|Tarix|əvvəl/.test(x)).slice(0, 4));

// App.
const a = await openApp(browser, width);
await a.getByRole('button', { name: /^Alacaq — kənar/ }).first().click(); await a.waitForTimeout(500);
await a.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click(); await a.waitForTimeout(500);
const d = a.getByRole('dialog').last();
await d.getByRole('combobox').selectOption({ label: 'Araz Market ASC' });
await d.getByPlaceholder('məs. 1 250,50').fill('1 000');
await d.locator('input[type="date"]').fill('2026-08-01');
await d.getByRole('button', { name: 'Yaz', exact: true }).click(); await a.waitForTimeout(900);
await d.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await a.waitForTimeout(800);
await a.getByRole('button', { name: /Ödəniş al/ }).filter({ visible: true }).filter({ has: a.locator('xpath=.') }).count();
const row = a.locator('main li, main [role="row"], main div').filter({ hasText: /^Araz Market ASC/ }).last();
await row.getByRole('button', { name: /Ödəniş al/ }).first().click(); await a.waitForTimeout(900);
const ad = a.getByRole('dialog').last().locator('input[type="date"]');
show('app pay modal', { text: (await dialogText(a))?.slice(0, 6), min: await ad.getAttribute('min'), value: await ad.inputValue() });
await ad.fill('2026-07-15'); await a.waitForTimeout(600);
show('app pay date 15.07.2026', (await dialogText(a))?.filter((x) => /tarix|Tarix|əvvəl/.test(x)).slice(0, 4));
await browser.close();
