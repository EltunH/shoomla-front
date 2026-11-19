// Group RS pre-gate reader check, item RS3a «Kassa icazəsi» (sahib@, Quba Bağı, one page): Reyestr › İşçilər grants
// Kamran Əliyev «Pul verir» and «Pul qəbul edir», takes «Pul qəbul edir» from Elşən Quliyev; then reads the payer /
// receiver lists of the Məsrəf, Sərmayə, Gəlir and Kassa əməliyyatı drawers, the salary dialog, «Tamamla» Sİ-011 and the
// materials «Alış» drawer (R-53: only people with the permission, P:15427-15428).
// Usage: node scripts/parity/s3-rs/rsx-kassa.mjs [width=1280] > <outside the repo>
import {
  cardByName, chromium, clearToasts, closeAll, dlg, financeTab, navTo, pickers, rowByName, show, start, toastAfter, wait,
} from './rsx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 768;
const HINT = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';
const PEOPLE = /Elçin|Elşən|Rauf|Kamran|Elnur/;
const browser = await chromium.launch();

async function flip(p, name, label) {
  const holder = phone ? cardByName(p, name) : rowByName(p, name);
  await holder.getByRole('button', { name: HINT }).click(); await wait(p, 500);
  const box = p.getByRole('dialog', { name: 'Kassa icazəsi' });
  await clearToasts(p);
  await box.getByRole('switch', { name: label }).click(); await wait(p, 500);
  const take = p.getByRole('button', { name: 'İcazəni al' });
  if (await take.count()) await take.click();
  const toast = await toastAfter(p);
  await wait(p, 500);
  await box.getByRole('button', { name: 'Bağla' }).click(); await wait(p, 400);
  return { toast, summary: await holder.innerText().then((t) => t.split('\n').filter((x) => /verir|qəbul|İcazə/.test(x))) };
}

try {
  const p = await start(browser, '/registry/staff', width);
  show('K1 Kamran out', await flip(p, 'Kamran Əliyev', 'Pul verir'));
  show('K2 Kamran in', await flip(p, 'Kamran Əliyev', 'Pul qəbul edir'));
  show('K3 Elşən in off', await flip(p, 'Elşən Quliyev', 'Pul qəbul edir'));
  const open = async (name) => { await p.locator('main').getByRole('button', { name, exact: true }).first().click(); await wait(p, 900); };
  await financeTab(p, width, 'Məsrəf');
  await open('Yeni məsrəf'); show('P Məsrəf', await pickers(p, PEOPLE)); await closeAll(p);
  await p.getByRole('button', { name: /Maaş hesabla/ }).first().click(); await wait(p, 900);
  show('P salary dialog', await pickers(p, PEOPLE)); await closeAll(p);
  await financeTab(p, width, 'Sərmayə');
  await open('Sərmayə əlavə et'); show('P Sərmayə', await pickers(p, PEOPLE)); await closeAll(p);
  await financeTab(p, width, 'Gəlir');
  await open('Yeni gəlir'); show('P Gəlir', await pickers(p, PEOPLE)); await closeAll(p);
  await financeTab(p, width, 'Kassa');
  await open('Kassa əməliyyatı'); show('P Kassa transfer', await pickers(p, PEOPLE));
  await dlg(p).getByLabel('Əməliyyat növü').selectOption('CASH_IN'); await wait(p, 400);
  show('P Kassa medaxil', await pickers(p, PEOPLE)); await closeAll(p);
  await navTo(p, width, '/field-work');
  const row = p.locator('main tr, main li').filter({ hasText: 'Sİ-011' }).first();
  await row.getByRole('button', { name: 'Tamamla', exact: true }).click(); await wait(p, 900);
  show('P Tamamla Sİ-011', await pickers(p, PEOPLE)); await closeAll(p);
  await navTo(p, width, '/materials');
  await p.locator('main').getByRole('button', { name: 'Alış', exact: true }).first().click(); await wait(p, 900);
  const price = dlg(p).getByLabel(/^Qiymət/).first();
  if (await price.count()) { await price.fill('48'); await wait(p, 400); }
  show('P Alış', await pickers(p, PEOPLE)); await closeAll(p);
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
