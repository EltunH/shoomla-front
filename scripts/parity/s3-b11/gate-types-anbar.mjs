// Gate S3 B11a (round 1), app: the Anbar tab before Tara, after a Tara round trip, and after a farm switch made on Tara.
// Usage: node scripts/parity/s3-b11/gate-types-anbar.mjs [width] [email]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.waitForTimeout(1500);
const lines = () => p.evaluate(() => document.querySelector('main').innerText.split('\n').filter(Boolean).slice(0, 40));
const reqs = [];
p.on('request', (r) => { if (/\/v1\//.test(r.url())) reqs.push(r.method() + ' ' + r.url().replace(/^.*\/v1/, '')); });
show('B0 Anbar fresh', await lines());
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.waitForTimeout(900);
await p.getByRole('button', { name: 'Anbar', exact: true }).click();
await p.waitForTimeout(900);
show('B1 Anbar after Tara', await lines());
// A category card picked on Anbar, then Tara, then back.
const card = p.locator('main button', { hasText: /^Gübrə-dərman/ }).first();
if (await card.count()) {
  await card.click();
  await p.waitForTimeout(700);
  show('B2 card picked', await lines());
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: 'Anbar', exact: true }).click();
  await p.waitForTimeout(700);
  show('B3 card kept after Tara', await lines());
}
// Farm switch on Tara, then Anbar.
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.waitForTimeout(600);
await p.locator('button[aria-label^="Bağ seçimi:"]').first().click();
await p.waitForTimeout(300);
await p.getByRole('menuitemradio', { name: /^Şamaxı Bağı/ }).click();
await p.waitForTimeout(1000);
await p.getByRole('button', { name: 'Anbar', exact: true }).click();
await p.waitForTimeout(1000);
show('B4 Anbar Şamaxı after a switch on Tara', await lines());
show('B5 requests', reqs);
await browser.close();
