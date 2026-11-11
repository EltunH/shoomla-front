// Gate S3 B11d2 round 2 (G-3): a «Geri qayıtma» of 1 Plastik yeşik from «Bakı Marketləri ASC» (Quba's tara) into Şamaxı
// Bağı, then every tara figure that reads taraCalc, before and after, under Quba Bağı, Şamaxı Bağı and «Bütün bağlar»:
// the alış balance line of Şamaxı, the qayıt holder line, the balance block (header + rows), the location detail of the
// Şamaxı store and of the party, the types table («bağda / kənarda»), the «harada nə qədər» modal. In-app only (a reload
// resets the MSW data). Usage: node scripts/parity/s3-b11/gate-money-r2-xfarm.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));

async function setFarm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi:"]:visible').first().click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1300);
}
async function pick(p, label, item) {
  const input = dialog(p).getByRole('combobox', { name: label }).first();
  await input.click();
  await wait(p, 250);
  const opts = dialog(p).getByRole('listbox').getByRole('option');
  const hit = opts.filter({ hasText: item });
  if (await hit.count()) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p, 600);
}
const sec = (p, re) => p.locator('section', { has: p.getByRole('heading', { name: re }) });
async function modalText(p, locator) {
  if (!(await locator.count())) return '(no row)';
  await locator.first().click();
  await wait(p, 800);
  const d = p.getByRole('dialog').last();
  const text = flat((await d.innerText()).replace(/\n+/g, ' | ')).slice(0, 400);
  await d.getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 300);
  return text;
}
async function blocks(p, tag) {
  const bal = sec(p, /^Balans — kimdə nə var/);
  if (await bal.count()) {
    show(`${tag} balance`, await bal.evaluate((s) => [s.querySelector('h2').parentElement.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 110), ...[...s.querySelectorAll('li > button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim())]));
    show(`${tag} detail Şamaxı`, await modalText(p, bal.locator('li > button', { hasText: 'Şamaxı Bağı' })));
    show(`${tag} detail Bakı`, await modalText(p, bal.locator('li > button', { hasText: 'Bakı Marketləri ASC' })));
  } else show(`${tag} balance`, '(no block)');
  const types = sec(p, /^Tara növləri/);
  show(`${tag} types`, await types.evaluate((s) => [...s.querySelectorAll('li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /Plastik yeşik/.test(t))));
  const rows = types.locator('li', { hasText: 'Plastik yeşik' });
  const n = await rows.count();
  for (let i = 0; i < n; i += 1) show(`${tag} harada ${i}`, await modalText(p, rows.nth(i).locator('button').first()));
}
async function formLines(p, tag) {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
  await wait(p);
  await pick(p, /^Hara\b/, 'Şamaxı Bağı');
  show(`${tag} alış Şamaxı line`, flat(await dialog(p).getByTestId('tara-balance').innerText()));
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('qayit');
  await wait(p, 700);
  await pick(p, /^Haradan/, 'Bakı Marketləri ASC');
  show(`${tag} qayıt holder line`, flat(await dialog(p).getByTestId('tara-balance').innerText()));
}

try {
  const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1200);
  for (const [farm, tag] of [['Quba Bağı', 'Q'], ['Şamaxı Bağı', 'S'], ['Bütün bağlar', 'ALL']]) {
    await setFarm(p, farm);
    await blocks(p, `B ${tag}`);
  }
  await setFarm(p, 'Quba Bağı');
  await formLines(p, 'B');
  // the qayıt into Şamaxı (the form is on qayıt with Bakı picked)
  await pick(p, /^Hara\b/, 'Şamaxı Bağı');
  const say = dialog(p).getByLabel('Say', { exact: false }).first();
  await say.fill('1');
  await say.blur();
  await wait(p, 900);
  show('W type / line', [await dialog(p).getByRole('combobox', { name: /^Tara növü/ }).evaluate((s) => s.options[s.selectedIndex]?.text), flat(await dialog(p).getByTestId('tara-balance').innerText())]);
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 1300);
  show('W toasts', await toasts(p));
  await formLines(p, 'A');
  await dialog(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);
  for (const [farm, tag] of [['Quba Bağı', 'Q'], ['Şamaxı Bağı', 'S'], ['Bütün bağlar', 'ALL']]) {
    await setFarm(p, farm);
    await blocks(p, `A ${tag}`);
  }
} finally {
  await browser.close();
}
