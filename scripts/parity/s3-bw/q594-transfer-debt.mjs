// Q594 b (fix after BW8j1): a kassa transfer sends `debt: true` only with «Borc münasibəti yaradır» on; with it off
// the key is left out. Measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı sends 1 ₼ to
// Şamaxı twice, first with the switch off, then on, and prints each full POST /v1/cash-operations body, the answer
// status, the /v1 answers >= 400 and the console errors, then the «Bağlararası» card texts of the balances tab.
// Usage: node scripts/parity/s3-bw/q594-transfer-debt.mjs [width] > scripts/parity/s3-bw/out/q594-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

const page = await openApp(browser, '/finance?tab=cash', width, 900, 'sahib@shoomla.az');
const bad = [];
const bodies = [];
page.on('request', (r) => {
  if (r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/v1/cash-operations'))
    bodies.push(r.postDataJSON());
});
page.on('response', async (r) => {
  if (r.url().includes('/v1/') && r.status() >= 400)
    bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`);
  if (r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/v1/cash-operations'))
    show('answer status', r.status());
});
page.on('console', (m) => {
  if (m.type() === 'error') bad.push(`console: ${m.text().slice(0, 200)}`);
});
await wait(page, 2000);
await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
await page.getByText('Quba Bağı', { exact: true }).last().click();
await wait(page, 1500);

const drawer = () => page.getByRole('dialog', { name: 'Kassa əməliyyatı' });
const pick = async (label, option) => {
  await drawer().getByRole('combobox', { name: label }).click();
  await wait(page, 500);
  await drawer().getByRole('option', { name: option, exact: true }).click();
  await wait(page, 400);
};
const transfer = async (tag, debtOn) => {
  await page.getByRole('button', { name: 'Kassa əməliyyatı' }).first().click();
  await drawer().waitFor();
  await wait(page, 600);
  await drawer().getByRole('combobox', { name: 'Əməliyyat növü' }).selectOption('TRANSFER');
  await drawer().getByRole('button', { name: /^Pul göndər/ }).click();
  await drawer().getByRole('combobox', { name: /^Digər bağ/ }).selectOption({ label: 'Şamaxı Bağı' });
  await drawer().getByRole('textbox', { name: /^Məbləğ/ }).fill('1');
  const box = drawer().getByRole('checkbox', { name: /^Borc münasibəti/ });
  if ((await box.isChecked()) !== debtOn) await box.click();
  show(`${tag} switch on`, await box.isChecked());
  await pick(/^Tapşırıq verən/, 'Elşən Quliyev');
  await pick(/^Ödəyən/, 'Elçin Şəfa');
  await wait(page, 800);
  await drawer().getByRole('button', { name: 'Əməliyyatı qeyd et' }).click();
  await wait(page, 1800);
  show(`${tag} body`, bodies.at(-1));
  show(`${tag} drawer open`, await drawer().count());
  show(`${tag} bad`, bad.splice(0));
};

// The «Alacaq — bağlararası» card of the kassa tab and its open section (the mock's NET per pair).
const interFarm = async (tag) => {
  await page.getByRole('button', { name: /^Alacaq — bağlararası/ }).first().click();
  await wait(page, 1200);
  const section = page.locator('section', { has: page.getByRole('heading', { name: /Alacaq — bağlararası/ }) });
  show(`${tag} inter-farm`, clean(await section.first().innerText()).slice(0, 260));
};

console.log(`== width ${width} ==`);
await interFarm('before');
await transfer('switch off', false);
await interFarm('after switch off');
await transfer('switch on', true);
await interFarm('after switch on');
show('final bad', bad.splice(0));
await browser.close();
