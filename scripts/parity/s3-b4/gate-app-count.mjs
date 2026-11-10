// S3 B4 gate round 1 (app): a stocktake moves unpriced stock — the strip and banner counts after each
// (prototype: strip = unpriced in-stock rows with qty > 0, banner = unpriced rows with qty > 0 not unusable).
// Usage: node scripts/parity/s3-b4/gate-app-count.mjs [width]
import { chromium, login, show, figures } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await login(browser, { width });
show('K0 before', await figures(p));
const anbarda = p.locator('section').filter({ has: p.getByRole('heading', { name: 'Anbarda', exact: true }) });
const rowOf = (name) => anbarda.locator('div.relative').filter({ hasText: name }).first();
// Stocktake Karbamid (unpriced 50 kq) to 0.
await rowOf('Karbamid').getByRole('button', { name: 'Sayım' }).click();
await p.waitForTimeout(600);
const d = p.getByRole('dialog').last();
await d.getByRole('textbox', { name: /Fiziki sayım/ }).fill('0');
await p.waitForTimeout(600);
const reason = d.getByRole('textbox', { name: /Fərqin səbəbi/ });
if (await reason.count()) await reason.fill('gate sayım');
show('K1 dialog buttons', await d.getByRole('button').allInnerTexts());
await d.getByRole('button').filter({ hasText: /Təsdiq|Yadda|Saxla|Düzəliş/ }).last().click();
await p.waitForTimeout(1500);
show('K1 after stocktake Karbamid → 0', { dialog: await p.getByRole('dialog').count(), f: await figures(p) });
// The transfer path (person pickers) was not driven by this gate (not verified live).
await browser.close();
