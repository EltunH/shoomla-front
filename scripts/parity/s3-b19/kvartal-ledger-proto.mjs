// S3 B20c inventory draft (LND-01): the land ledger rows of Quba Bağı as the screen shows them, to compare with the
// kvartal export's «Suvarma» / «İstifadə» / «Torpaq sahibi» cells (the export reads the kvartal object, P:14256).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/kvartal-ledger-proto.mjs
import { chromium, openFin, show, finFarm } from '../fin-a/lib.mjs';

const browser = await chromium.launch();
const p = await openFin(browser, 1280, { noNav: true });
await finFarm(p, 'Quba Bağı');
await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
await p.waitForTimeout(900);
show('ledger rows', await p.evaluate(() => [...document.querySelectorAll('.agri-row, [style*="grid-template-columns"]')].filter((r) => r.offsetParent && /kvartal/.test(r.innerText) && r.innerText.length < 300).map((r) => r.innerText.replace(/\n+/g, ' | ')).slice(0, 12)));
await p.getByText('3-cü kvartal', { exact: true }).first().click();
await p.waitForTimeout(900);
show('3-cü kvartal detail', await p.evaluate(() => document.querySelector('.agri-view')?.innerText.split(/\n/).map((t) => t.trim()).filter(Boolean).slice(0, 40)));
await browser.close();
