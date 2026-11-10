// S3 B1 gate round 2, app side: hover on the disabled «Yaz» / «Ləğv et», on «Bağla» / «Geri»; saved amounts of the
// `_pnum` separator cases and the 3-decimal rounding cases («1,005») with the POST body and the Alacaq total; «Ləğv et»
// while sending (3 s); the list read failure (G-4): the card, retry after the read works again, «Yaz» after it.
// Usage: node scripts/parity/s3-b1/gate-r2-app.mjs [width]
import { chromium, openApp, dialogText, show, appToasts, gate, btnState } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const css = (loc) => loc.first().evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor} ${c.color} ${c.cursor} filter=${c.filter}${b.disabled ? ' disabled' : ''}`; });
const total = async (p) => { const t = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean); const i = t.findIndex((x) => x.startsWith('Alacaq — kənar')); return t.slice(i, i + 2).join(' '); };

const p = await openApp(browser, width);
const bodies = [];
p.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('opening-balances') && !r.url().includes('cancel')) bodies.push(r.postData()); });
show('Alacaq before', await total(p));
await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click(); await p.waitForTimeout(500);
await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click(); await p.waitForTimeout(800);
const d = () => p.getByRole('dialog').last();
const yaz = d().getByRole('button', { name: 'Yaz', exact: true });
const bagla = d().getByRole('button', { name: 'Bağla', exact: true }).last();
show('Yaz disabled', await css(yaz));
await yaz.hover({ force: true }); await p.waitForTimeout(300);
show('Yaz disabled hover', await css(yaz));
show('Bağla', await css(bagla));
await bagla.hover(); await p.waitForTimeout(300);
show('Bağla hover', await css(bagla));
const amt = d().getByPlaceholder('məs. 1 250,50');
const nOpt = await d().getByRole('combobox').locator('option').count();
show('party options', nOpt - 1);
for (const [i, v] of ['1,005', '1,250.50', '10,075', '.5'].slice(0, nOpt - 1).entries()) {
  await d().getByRole('combobox').selectOption({ index: i + 1 });
  await amt.fill(v); await p.waitForTimeout(150);
  await yaz.click(); await p.waitForTimeout(900);
}
show('POST amounts', bodies.map((b) => { const j = JSON.parse(b); return `${j.partyId}:${j.amount}`; }));
let t = await dialogText(p);
show('list after saves', t.slice(t.indexOf('BU BAĞIN İLKİN QALIQLARI')));
await d().getByRole('button', { name: 'Ləğv', exact: true }).first().click(); await p.waitForTimeout(300);
const cx = d().getByRole('button', { name: 'Ləğv et', exact: true });
const geri = d().getByRole('button', { name: 'Geri', exact: true });
await cx.hover({ force: true }); await p.waitForTimeout(300);
show('Ləğv et disabled hover', await css(cx));
show('Geri', await css(geri));
await geri.hover(); await p.waitForTimeout(300);
show('Geri hover', await css(geri));
await d().getByLabel(/Səbəb/).fill('gate r2');
await gate(p, 3000);
await cx.click(); await p.waitForTimeout(400);
show('Ləğv et sending', await btnState(cx));
show('Geri sending', await btnState(geri));
await p.waitForTimeout(3200);
await gate(p, 0);
show('after cancel', { toasts: await appToasts(p), view: (await dialogText(p)).slice(0, 4) });
await bagla.click(); await p.waitForTimeout(600);
show('Alacaq after', await total(p));

// G-4: failed list read, then retry once the read works.
await p.evaluate(() => { window.__gate.failGet = 500; });
await p.reload(); await p.waitForTimeout(1800);
await p.evaluate(() => { window.__gate.failGet = 500; });
await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click(); await p.waitForTimeout(500);
await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click();
await p.waitForTimeout(4000);
await d().getByRole('combobox').selectOption({ index: 1 });
await amt.fill('10'); await p.waitForTimeout(200);
show('G-4 failed read: dialog', await dialogText(p));
show('G-4 failed read: Yaz', await css(yaz));
show('G-4 toasts', await appToasts(p));
const err = d().getByRole('button', { name: /Yenidən cəhd/ });
const box = await err.first().evaluate((b) => { let e = b; while (e && e.parentElement && !e.parentElement.matches('[role="dialog"] .flex-col')) e = e.parentElement; const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }).catch(() => 'n/a');
show('G-4 error block box', box);
if (process.env.SHOT_DIR) await p.screenshot({ path: `${process.env.SHOT_DIR}/gate-r2-listfail-${width}.png` });
await p.evaluate(() => { window.__gate.failGet = 0; });
await err.first().click(); await p.waitForTimeout(1500);
show('G-4 after retry: dialog', await dialogText(p));
show('G-4 after retry: Yaz', await css(yaz));
await p.context().close();
await browser.close();
