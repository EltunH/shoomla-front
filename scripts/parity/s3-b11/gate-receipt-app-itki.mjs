// Gate S3 B11d1 (round 1) on the app: an itki save (I-18): the toast, the journal row and the Ziyan row read back from
// the mock API; a kocur into Şamaxı Bağı (I-19) and its journal row.
// Usage: node scripts/parity/s3-b11/gate-receipt-app-itki.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const lines = (p, re) => p.evaluate((src) => document.body.innerText.split('\n').filter((t) => new RegExp(src).test(t)), re);

try {
  const p = await openApp(browser, '/materials', width);
  let token = '';
  p.on('request', (r) => { const a = r.headers().authorization; if (a) token = a; });
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  const top = () => p.evaluate(() => { const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Qəbz jurnalı'); return s ? [...s.querySelectorAll('tbody tr')].slice(0, 1).map((tr) => [...tr.cells].map((c) => c.innerText).join(' | ')) : null; });

  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('itki');
  await dialog(p).getByLabel(/^Say/).fill('2');
  await dialog(p).getByLabel(/^İtki səbəbi/).fill('sındı');
  await wait(p);
  const from = dialog(p).getByRole('combobox', { name: /^Haradan/ });
  await from.click();
  await from.locator('xpath=..').getByRole('option', { name: 'Quba Bağı' }).click();
  await wait(p, 800);
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 900);
  show('I-18 toast', await lines(p, 'yazıldı'));
  show('I-18 journal top', await top());
  const wo = await p.evaluate(async (token) => (await fetch('http://localhost:3000/v1/finance/write-offs?farmId=f1', { headers: { Authorization: token } })).json(), token);
  const rows = (wo.data?.months ?? []).flatMap((m) => m.rows);
  show('I-18 Ziyan rows', rows.filter((r) => /Tara itkisi/.test(JSON.stringify(r))).map((r) => JSON.stringify(r).slice(0, 500)));

  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('kocur');
  await dialog(p).getByRole('combobox', { name: /^Tara növü/ }).selectOption({ label: 'Taxta palet · 15 ₼' });
  await dialog(p).getByLabel(/^Say/).fill('1');
  await wait(p);
  const to = dialog(p).getByRole('combobox', { name: /^Hara\b/ });
  await to.click();
  await to.locator('xpath=..').getByRole('option', { name: 'Şamaxı Bağı' }).click();
  await wait(p, 800);
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 900);
  show('I-19 toast', await lines(p, 'yazıldı'));
  show('I-19 journal top', await top());
  const types = await p.evaluate(async (token) => (await fetch('http://localhost:3000/v1/tara/types?farmId=f2', { headers: { Authorization: token } })).json(), token);
  show('I-19 Şamaxı types', JSON.stringify(types).slice(0, 600));
} finally {
  await browser.close();
}
