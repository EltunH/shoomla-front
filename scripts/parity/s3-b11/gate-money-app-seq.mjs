// Gate S3 B11d2: replays money-app.mjs steps A1-A6 in the app (alış, Say 2, amount 0 / '' / -5 / 7.5, Nisyə, Nağd,
// pick «Tapşırıq verən») and reports after each step whether the dialog is still there, plus console errors.
// Usage: node scripts/parity/s3-b11/gate-money-app-seq.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const errors = [];
const snap = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].find((d) => d.innerText.includes('Qəbzi yaz'));
    const dialogs = [...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.slice(0, 60).replace(/\n+/g, ' | '));
    if (!c) return { dialog: false, dialogs, url: location.pathname + location.search, body: document.body.innerText.slice(0, 200).replace(/\n+/g, ' | ') };
    return {
      dialog: true,
      combos: [...c.querySelectorAll('[role=combobox]')].map((i) => i.value ?? ''),
      amount: c.querySelector('input[placeholder="cəm məbləğ ₼"]')?.value,
      error: c.querySelector('[role=alert]')?.innerText.trim() ?? null,
    };
  });
async function field(p, label, value) {
  const el = dialog(p).getByLabel(label, { exact: false }).first();
  await el.fill(value);
  await el.blur();
  await wait(p);
}

try {
  const p = await openApp(browser, '/materials', width);
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
  p.on('pageerror', (e) => errors.push(`pageerror ${e.message.slice(0, 300)}`));
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
  await wait(p);
  await field(p, 'Say', '2');
  show('qty 2', await snap(p));
  for (const label of [/^Təchizatçı/, /^Tapşırıq verən/, /^Ödəyən/]) {
    await dialog(p).getByRole('combobox', { name: label }).click();
    await wait(p, 250);
    await p.keyboard.press('Escape');
    await wait(p);
    show(`after Escape in ${label.source}`, await snap(p));
  }
  for (const v of ['0', '', '-5', '7.5']) {
    await field(p, 'Cəm məbləğ (₼)', v);
    show(`amount «${v}»`, await snap(p));
  }
  await dialog(p).getByRole('button', { name: 'Nisyə (veriləcək)' }).click();
  await wait(p);
  show('Nisyə', await snap(p));
  await dialog(p).getByRole('button', { name: 'Nağd' }).click();
  await wait(p);
  show('Nağd', await snap(p));
  const input = dialog(p).getByRole('combobox', { name: /^Tapşırıq verən/ });
  await input.click();
  await wait(p, 250);
  await dialog(p).getByRole('listbox').getByRole('option').filter({ hasText: /^Elşən Quliyev$/ }).first().click();
  await wait(p);
  show('picked', await snap(p));
  show('errors', errors);
} finally {
  await browser.close();
}
