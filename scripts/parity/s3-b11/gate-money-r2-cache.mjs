// Gate S3 B11d2 round 2 (G-1, G-2): after the Gəlir save of a pending «qaldı» receipt, back on Materiallar › Tara by
// in-app navigation (a reload resets the MSW data): the journal, the balance block, the types table, the «harada nə
// qədər» modal, the next form's holder balance and pending number. Then an ordinary Gəlir save (no tara): toast, the
// drawer closes, the list grows, no tara request follows. Usage: node scripts/parity/s3-b11/gate-money-r2-cache.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const today = new Date().toISOString().slice(0, 10);
let reqs = [];

async function toTara(p) {
  await p.getByRole('link', { name: /Materiallar/ }).first().click();
  await p.getByRole('button', { name: 'Tara', exact: true }).waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1200);
}
async function pick(p, root, label, item) {
  const input = root.getByRole('combobox', { name: label }).first();
  await input.click();
  await wait(p, 250);
  const opts = root.getByRole('listbox').getByRole('option');
  const hit = item ? opts.filter({ hasText: item }) : opts;
  if (await hit.count()) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p, 400);
}
const section = (p, re) =>
  p.evaluate((src) => {
    const sec = [...document.querySelectorAll('section')].find((s) => new RegExp(src).test(s.querySelector('h2')?.innerText ?? ''));
    if (!sec) return null;
    const rows = [...sec.querySelectorAll('tbody tr, li')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const head = sec.querySelector('h2').parentElement.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 160);
    return { head, rows: rows.filter((r) => /Bakı Marketləri|Quba Bağı|Plastik yeşik|TA-/.test(r)).slice(0, 6) };
  }, re.source);
async function harada(p) {
  const sec = p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
  await sec.locator('li', { hasText: 'Plastik yeşik' }).locator('button').first().click();
  await wait(p, 800);
  const d = p.getByRole('dialog').last();
  const text = (await d.innerText()).replace(/\n+/g, ' | ');
  await d.getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 300);
  return text;
}
async function snapshot(p, tag) {
  show(`${tag} journal`, await section(p, /^Qəbz jurnalı/));
  show(`${tag} balance`, await section(p, /^Balans — kimdə nə var/));
  show(`${tag} types`, await section(p, /^Tara növləri/));
  show(`${tag} harada`, await harada(p));
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('qaldi');
  await wait(p);
  await pick(p, dialog(p), /^Haradan/, 'Bakı Marketləri ASC');
  const say = dialog(p).getByLabel('Say', { exact: false }).first();
  await say.fill('1');
  await say.blur();
  await wait(p, 900);
  show(`${tag} form holder`, (await dialog(p).getByTestId('tara-balance').innerText()).replace(/\n+/g, ' | '));
}
async function incomeSave(p, d) {
  await d.getByLabel(/^Tarix/).fill(today);
  const cat = d.getByRole('combobox', { name: /^Kateqoriya/ });
  if (!(await cat.inputValue())) await cat.selectOption({ label: 'Xidmət / Digər gəlir' });
  await pick(p, d, /^Qəbul edən/, null);
  await wait(p, 600);
  reqs = [];
  await p.locator('button[form=finance-income]').click();
  await wait(p, 1800);
}

try {
  const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
  p.on('request', (r) => { if (/\/v1\//.test(r.url())) reqs.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1200);
  await snapshot(p, 'B0');
  // the pending qaldı → Gəlir drawer → save
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 1200);
  const inc = p.getByRole('dialog', { name: 'Yeni gəlir' });
  show('Q1 note', await inc.getByLabel(/^Qeyd/).inputValue());
  await incomeSave(p, inc);
  show('Q1 toasts', await toasts(p));
  show('Q1 requests after save', reqs);
  await toTara(p);
  await snapshot(p, 'A1');
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 1200);
  show('Q2 note', await inc.getByLabel(/^Qeyd/).inputValue());
  await incomeSave(p, inc);
  show('Q2 toasts', await toasts(p));
  await toTara(p);
  show('A2 journal', await section(p, /^Qəbz jurnalı/));
  // an ordinary Gəlir (no tara) on Maliyyə › Gəlir
  await p.getByRole('link', { name: /^Maliyyə/ }).first().click();
  await wait(p, 900);
  await p.getByRole('tab', { name: /^Gəlir/ }).first().click().catch(() => p.getByRole('button', { name: /^Gəlir$/ }).first().click());
  await wait(p, 900);
  const rowsBefore = await p.locator('main tbody tr').count();
  await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
  const d = p.getByRole('dialog', { name: 'Yeni gəlir' });
  await d.waitFor();
  await wait(p, 500);
  await d.getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
  await wait(p, 600);
  await d.getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ label: 'Xidmət / Digər gəlir' });
  await d.getByRole('textbox', { name: /^Məbləğ/ }).fill('5');
  await pick(p, d, /^Müştəri/, 'Bakı Marketləri ASC');
  await incomeSave(p, d);
  show('O1 toasts', await toasts(p));
  show('O1 drawer after', await d.count());
  show('O1 requests after save', reqs);
  show('O1 rows before / after', [rowsBefore, await p.locator('main tbody tr').count()]);
  show('O1 url', new URL(p.url()).pathname + new URL(p.url()).search);
} finally {
  await browser.close();
}
