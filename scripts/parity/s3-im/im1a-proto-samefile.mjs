// S3 IM1a: the prototype file input picked twice with the same file, with an edit of the box in between (B-23).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-im/im1a-proto-samefile.mjs
import { openFin, finFarm, show } from '../fin-a/lib.mjs';
import { chromium } from '../proto.mjs';

const browser = await chromium.launch();
const p = await openFin(browser, 1280, { noNav: true });
await finFarm(p, 'Quba Bağı');
await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
await p.waitForTimeout(800);
await p.locator('main button', { hasText: /^İmport$/ }).first().click();
await p.waitForTimeout(500);
const file = p.locator('input[type=file]');
const box = p.locator('textarea').last();
await file.setInputFiles('scripts/parity/s3-im/out/reg-fixture-bom-crlf.csv');
await p.waitForTimeout(500);
show('S1 first pick', (await box.inputValue()).slice(0, 40));
await box.fill('başqa mətn');
await p.waitForTimeout(300);
await file.setInputFiles('scripts/parity/s3-im/out/reg-fixture-bom-crlf.csv');
await p.waitForTimeout(500);
show('S2 same file after an edit', (await box.inputValue()).slice(0, 40));
await browser.close();
