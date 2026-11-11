// S3 B11b M-02 on the app (MSW mock): «Balans — kimdə nə var», the location detail and «harada nə qədər».
// Counterpart of scripts/parity/mat/tara-tab.mjs and tara-modals.mjs proto.
// Usage: node scripts/parity/s3-b11/balance-app.mjs [width] [email] [f1|all]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const farm = process.argv[4] ?? 'f1';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.getByText('Anbarda', { exact: true }).first().waitFor();
if (farm === 'all') {
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.waitForTimeout(800);
}
await p.getByRole('button', { name: 'Tara', exact: true }).click();
const card = p.locator('section', { has: p.getByRole('heading', { name: 'Balans — kimdə nə var' }) });
await card.locator('li').first().waitFor();
const rows = () => card.locator('li > button').evaluateAll((a) => a.map((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return [b.innerText.replace(/\n/g, ' | '), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.padding, b.title]; }));
show('B0 head', await card.evaluate((s) => { const head = s.firstElementChild; const pill = [...head.querySelectorAll('span')].find((x) => /^Bizdə/.test(x.innerText)); const pc = pill && getComputedStyle(pill); return { text: head.innerText.split('\n'), pill: pill && [pill.innerText, pc.color, pc.backgroundColor, pc.borderTopColor, pc.padding, pc.fontSize] }; }));
show('B1 rows', await rows());
await card.locator('select').selectOption({ label: 'Plastik yeşik' });
show('B2 type filter', [await rows(), await card.getByText(/^Bizdə/).innerText()]);
await card.locator('select').selectOption('');
await card.getByRole('textbox').fill('bakı');
show('B3 search bakı', await rows());
await card.getByRole('textbox').fill('zzz');
show('B3 search zzz', await card.getByText('Axtarışa/filtrə uyğun yer tapılmadı.').count());
await card.getByRole('textbox').fill('');
const dialog = () => p.getByRole('dialog');
const dlg = () => dialog().evaluate((d) => { const r = d.getBoundingClientRect(); return { box: [Math.round(r.width), Math.round(r.height)], text: d.innerText.split('\n').map((x) => x.trim()).filter(Boolean), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.disabled ? ' (disabled)' : ''}`) }; });
for (const name of [/^Bakı Marketləri ASC/, /^Aaf Meyvə MMC/, /^Quba Bağı/]) {
  const row = card.locator('li > button').filter({ hasText: name });
  if (!(await row.count())) continue;
  await row.first().click();
  await dialog().waitFor();
  show(`L ${name}`, await dlg());
  await p.keyboard.press('Escape');
  await p.mouse.click(4, 4);
  show('L kept after Escape / outside', await dialog().isVisible());
  await dialog().getByRole('button', { name: 'Bağla' }).click();
}
const types = p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
for (const name of [/^Plastik yeşik/, /^Köhnə səbət/]) {
  await types.getByRole('button', { name }).first().click();
  await dialog().waitFor();
  show(`W ${name}`, await dlg());
  await dialog().getByRole('button', { name: 'Bağla' }).click();
}
show('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
