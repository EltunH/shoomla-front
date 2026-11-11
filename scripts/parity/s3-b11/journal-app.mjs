// S3 B11c M-02 on the app (MSW mock): «Qəbz jurnalı» and «Tara qəbzi — {id}». Counterpart of
// scripts/parity/mat/tara-tab.mjs and tara-modals.mjs proto. Usage: node scripts/parity/s3-b11/journal-app.mjs [width] [email] [f1|all]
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
const card = p.locator('section', { has: p.getByRole('heading', { name: 'Qəbz jurnalı' }) });
await card.locator('tbody tr').first().waitFor();
const state = () => card.evaluate((s) => {
  const table = s.querySelector('table');
  const wrap = table.parentElement;
  const counter = [...s.querySelectorAll('span')].find((x) => / qəbz$/.test(x.innerText))?.innerText;
  const rows = [...s.querySelectorAll('tbody tr')].map((tr) => [...tr.cells].map((c) => c.innerText));
  const chip = s.querySelector('tbody tr td:nth-child(3) span');
  const cc = chip && getComputedStyle(chip);
  return { counter, rows: rows.length, first: rows.slice(0, 3), table: Math.round(table.getBoundingClientRect().width), wrap: Math.round(wrap.getBoundingClientRect().width), chip: cc && [cc.color, cc.backgroundColor, cc.padding, cc.fontSize], more: [...s.querySelectorAll('button')].map((b) => b.innerText).filter((x) => /Daha çox|Filtri/.test(x)), empty: [...s.querySelectorAll('p')].map((x) => x.innerText).filter((x) => /qəbz/.test(x)) };
});
show('J0', await state());
const search = card.getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' });
for (const q of ['TA-01', 'bakı', 'zzz']) {
  await search.fill(q);
  await p.waitForTimeout(500);
  show(`J1 search ${q}`, await state());
}
await card.getByRole('button', { name: 'Filtri təmizlə' }).click();
await card.getByRole('combobox', { name: 'Növ — hamısı' }).selectOption('sayim');
await p.waitForTimeout(500);
show('J2 kind sayim', await state());
await card.getByRole('button', { name: 'Filtri təmizlə' }).click();
await p.waitForTimeout(400);
const more = card.getByRole('button', { name: /Daha çox göstər/ });
if (await more.count()) {
  await more.click();
  await p.waitForTimeout(500);
  show('J3 after more', await state());
}
for (const id of ['TA-011', 'TA-004', 'TA-006', 'TA-014']) {
  const row = card.locator('tbody tr', { hasText: id }).first();
  if (!(await row.count())) continue;
  await row.click();
  const dialog = p.getByRole('dialog');
  await dialog.getByText('Sənəd №').waitFor();
  show(`D ${id}`, await dialog.evaluate((d) => { const r = d.getBoundingClientRect(); return { box: [Math.round(r.width), Math.round(r.height)], rows: [...d.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' = ')) }; }));
  await p.keyboard.press('Escape');
  show('D kept', await dialog.isVisible());
  await dialog.getByRole('button', { name: 'Bağla' }).click();
}
show('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
