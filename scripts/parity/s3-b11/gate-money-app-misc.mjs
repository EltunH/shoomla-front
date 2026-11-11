// Gate S3 B11d2, app: edge rows of the alış money block and Q91.
//  M1 alış picks (supplier, assigned, payer) then «Hara» → Şamaxı Bağı: what stays; the Şamaxı lists.
//  M2 «+ Yeni təchizatçı əlavə et… (tam forma)»: the dialog, a save, the pick, the receipt form still open.
//  M3 «+ Yeni işçi əlavə et… (tam forma)»: state of the add row.
//  M4 double click «Qəbzi yaz» on an alış with money: POST count, toast.
//  M5 Q91 qayıt from the holder into Şamaxı Bağı: Şamaxı store before / after (alış balance line), the party's holding.
// Usage: node scripts/parity/s3-b11/gate-money-app-misc.mjs [width] [email]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], li[role=status], [role=status]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
async function openForm(p, kind) {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(p);
}
async function pick(p, root, label, item) {
  const input = root.getByRole('combobox', { name: label }).first();
  await input.click();
  await wait(p, 250);
  const opts = root.getByRole('listbox').getByRole('option');
  const all = await opts.allInnerTexts();
  const hit = item ? opts.filter({ hasText: item }) : opts;
  if (await hit.count()) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p, 300);
  return all;
}
async function qty(p, v) {
  const el = dialog(p).getByLabel('Say', { exact: false }).first();
  await el.fill(v);
  await el.blur();
  await wait(p, 700);
}
const combos = (p) => dialog(p).evaluate((d) => [...d.querySelectorAll('[role=combobox]')].filter((i) => i.tagName === 'INPUT').map((i) => `${i.closest('div.relative')?.parentElement?.querySelector('label')?.innerText.trim() ?? '?'}=${i.value}`));
const balance = (p) => dialog(p).getByTestId('tara-balance').innerText().catch(() => null);
const cancel = async (p) => { await dialog(p).getByRole('button', { name: 'İmtina' }).click(); await wait(p); };

try {
  const p = await openApp(browser, '/materials', width, 900, email);
  let posts = 0;
  p.on('request', (r) => { if (r.method() === 'POST' && /\/tara\/receipts$/.test(r.url())) posts += 1; });
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);

  // M1
  await openForm(p, 'alis');
  await qty(p, '2');
  await pick(p, dialog(p), /^Təchizatçı/, 'Box Pak MMC');
  await pick(p, dialog(p), /^Tapşırıq verən/, null);
  await pick(p, dialog(p), /^Ödəyən/, null);
  const amount = dialog(p).getByLabel('Cəm məbləğ (₼)');
  await amount.fill('7.5');
  await amount.blur();
  await wait(p);
  show('M1 Quba picks', await combos(p));
  await pick(p, dialog(p), /^Hara\b/, 'Şamaxı Bağı');
  await wait(p, 700);
  show('M1 after Hara Şamaxı', await combos(p));
  show('M1 Şamaxı amount', await amount.inputValue());
  show('M1 Şamaxı supplier list', await pick(p, dialog(p), /^Təchizatçı/, ''));
  show('M1 Şamaxı assigned list', await pick(p, dialog(p), /^Tapşırıq verən/, ''));
  show('M1 Şamaxı payer list', await pick(p, dialog(p), /^Ödəyən/, ''));
  await pick(p, dialog(p), /^Hara\b/, 'Quba Bağı');

  // M3
  await dialog(p).getByRole('combobox', { name: /^Tapşırıq verən/ }).click();
  await wait(p, 250);
  const addW = dialog(p).getByRole('button', { name: /Yeni işçi/ });
  show('M3 worker add', await addW.evaluate((b) => ({ text: b.innerText, disabled: b.disabled, title: b.title, cursor: getComputedStyle(b).cursor })).catch(() => null));
  await p.keyboard.press('Escape');
  await wait(p, 300);

  // M2
  await dialog(p).getByRole('combobox', { name: /^Təchizatçı/ }).click();
  await wait(p, 250);
  await dialog(p).getByRole('button', { name: /Yeni təchizatçı/ }).click();
  await wait(p, 800);
  const dialogs = await p.getByRole('dialog').evaluateAll((ds) => ds.map((d) => d.querySelector('h2')?.innerText ?? d.innerText.slice(0, 40)));
  show('M2 dialogs', dialogs);
  const party = p.getByRole('dialog').filter({ hasNotText: 'Qəbzi yaz' }).last();
  const nameInput = party.getByRole('textbox').first();
  await nameInput.fill('Gate Tədarük MMC');
  await wait(p, 200);
  show('M2 party form fields', await party.evaluate((d) => [...d.querySelectorAll('label')].map((l) => l.innerText.trim().replace(/\s+/g, ' ')).slice(0, 8)));
  const submit = party.getByRole('button', { name: /Yadda saxla|Əlavə et|Saxla/ }).last();
  show('M2 submit', await submit.innerText().catch(() => null));
  await submit.click().catch(() => null);
  await wait(p, 1200);
  show('M2 toasts', await toasts(p));
  show('M2 dialogs after', await p.getByRole('dialog').evaluateAll((ds) => ds.map((d) => d.querySelector('h2')?.innerText ?? d.innerText.slice(0, 40))));
  show('M2 picks after', (await dialog(p).count()) ? await combos(p) : 'NO TARA DIALOG');

  // M4
  if (await dialog(p).count()) {
    await pick(p, dialog(p), /^Tapşırıq verən/, null);
    await pick(p, dialog(p), /^Ödəyən/, null);
    await wait(p, 600);
    posts = 0;
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
    await wait(p, 1500);
    show('M4 posts after dblclick', posts);
    show('M4 toasts', await toasts(p));
    show('M4 dialog after', await dialog(p).count());
  }

  // M5 Q91
  await openForm(p, 'alis');
  await pick(p, dialog(p), /^Hara\b/, 'Şamaxı Bağı');
  await wait(p, 700);
  show('M5 Şamaxı store before', await balance(p));
  await cancel(p);
  await openForm(p, 'qayit');
  const holders = await pick(p, dialog(p), /^Haradan/, null);
  show('M5 holders', holders);
  show('M5 party balance before', await balance(p));
  await pick(p, dialog(p), /^Hara\b/, 'Şamaxı Bağı');
  await qty(p, '1');
  show('M5 qayit Şamaxı form', { combos: await combos(p), balance: await balance(p), type: await dialog(p).getByRole('combobox', { name: /^Tara növü/ }).evaluate((s) => s.options[s.selectedIndex]?.text), error: await dialog(p).getByRole('alert').innerText().catch(() => null) });
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 1200);
  show('M5 toasts', await toasts(p));
  await openForm(p, 'alis');
  await pick(p, dialog(p), /^Hara\b/, 'Şamaxı Bağı');
  await wait(p, 700);
  show('M5 Şamaxı store after', await balance(p));
  await cancel(p);
  await openForm(p, 'qayit');
  await pick(p, dialog(p), /^Haradan/, null);
  show('M5 party balance after', await balance(p));
  await cancel(p);
} finally {
  await browser.close();
}
