// Gate S3 B11d2, app: double clicks on the money paths. D1 qaldı «Qəbzi yaz» double click (no request: toasts and
// drawers counted); D2 the Gəlir drawer «save» double click with the pending receipt (POST other-income count, toasts);
// D3 satış «Qəbzi yaz» double click (POST receipts count, Məsrəf drawers).
// Usage: node scripts/parity/s3-b11/gate-money-app-dbl.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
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
async function pickFirst(p, root, label) {
  await root.getByRole('combobox', { name: label }).first().click();
  await wait(p, 250);
  await root.getByRole('listbox').getByRole('option').first().click();
  await wait(p, 300);
}
async function qty(p, v) {
  const el = dialog(p).getByLabel('Say', { exact: false }).first();
  await el.fill(v);
  await el.blur();
  await wait(p, 700);
}
async function toTara(p) {
  await p.getByRole('link', { name: /Materiallar/ }).first().click();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 600);
}

try {
  const p = await openApp(browser, '/materials', width);
  const posts = { receipts: 0, income: 0 };
  p.on('request', (r) => {
    if (r.method() !== 'POST') return;
    if (/\/tara\/receipts$/.test(r.url())) posts.receipts += 1;
    if (/\/finance\/other-income$|\/finance\/income$|\/finance\/sales$/.test(r.url())) posts.income += 1;
  });
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);

  // D1
  await openForm(p, 'qaldi');
  await pickFirst(p, dialog(p), /^Haradan/);
  await qty(p, '1');
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
  await wait(p, 1200);
  show('D1 toasts', await toasts(p));
  show('D1 income drawers', await p.getByRole('dialog', { name: 'Yeni gəlir' }).count());

  // D2
  const inc = p.getByRole('dialog', { name: 'Yeni gəlir' });
  await inc.getByLabel(/^Tarix/).fill(new Date().toISOString().slice(0, 10));
  await inc.getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ index: 1 });
  await pickFirst(p, inc, /^Qəbul edən/);
  await wait(p, 600);
  await p.locator('button[form=finance-income]').dblclick();
  await wait(p, 1500);
  show('D2 income posts', posts.income);
  show('D2 toasts', await toasts(p));

  // D3
  await toTara(p);
  await openForm(p, 'satis');
  await qty(p, '1');
  await pickFirst(p, dialog(p), /^Hara\b/);
  posts.receipts = 0;
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
  await wait(p, 1500);
  show('D3 receipt posts', posts.receipts);
  show('D3 toasts', await toasts(p));
  show('D3 expense drawers', await p.getByRole('dialog', { name: 'Yeni məsrəf' }).count());
} finally {
  await browser.close();
}
