// S3 B1 gate round 2, prototype side (owner data): hover on the disabled «Yaz» / «Ləğv et», on «Bağla» / «Geri»;
// saved amounts of the `_pnum` separator cases and the 3-decimal rounding cases («1,005»), with the Alacaq total.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b1/gate-r2-proto.mjs [width]
import { chromium, openFin, modal, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const main = (p) => p.locator('main').first().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const card = async (p, label) => { await p.locator('main').getByText(label, { exact: true }).first().click().catch(() => undefined); await p.waitForTimeout(500); };
const total = async (p) => { const t = await main(p); const i = t.indexOf('Alacaq — kənar'); return t.slice(i, i + 2).join(' '); };
const sel = (p) => p.locator('select').filter({ has: p.locator('option', { hasText: '— seçin' }) }).last();
const amt = (p) => p.locator('input[placeholder="məs. 1 250,50"]');
const css = (loc) => loc.first().evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor} ${c.color} ${c.cursor} filter=${c.filter}`; });

const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
show('Alacaq before', await total(p));
await card(p, 'Alacaq — kənar');
await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click(); await p.waitForTimeout(400);
const yaz = p.getByRole('button', { name: 'Yaz', exact: true });
const bagla = p.getByRole('button', { name: 'Bağla', exact: true }).last();
show('Yaz disabled', await css(yaz));
await yaz.hover({ force: true }); await p.waitForTimeout(250);
show('Yaz disabled hover', await css(yaz));
show('Bağla', await css(bagla));
await bagla.hover(); await p.waitForTimeout(250);
show('Bağla hover', await css(bagla));
const cases = ['1,005', '1,250.50', '.5', '10,075'];
for (const [i, v] of cases.entries()) {
  await sel(p).selectOption({ index: i + 1 });
  await amt(p).fill(v); await p.waitForTimeout(150);
  await yaz.click(); await p.waitForTimeout(400);
}
const t = (await modal(p)).text;
show('list after saves', t.slice(t.indexOf('BU BAĞIN İLKİN QALIQLARI')));
await p.getByRole('button', { name: 'Ləğv', exact: true }).first().click(); await p.waitForTimeout(300);
const cx = p.getByRole('button', { name: 'Ləğv et', exact: true });
const geri = p.getByRole('button', { name: 'Geri', exact: true });
await cx.hover({ force: true }); await p.waitForTimeout(250);
show('Ləğv et disabled hover', await css(cx));
show('Geri', await css(geri));
await geri.hover(); await p.waitForTimeout(250);
show('Geri hover', await css(geri));
await geri.click(); await p.waitForTimeout(300);
await bagla.click(); await p.waitForTimeout(500);
show('Alacaq after', await total(p));
await p.context().close();
await browser.close();
