// Gate S3 B11d1 (round 1) on the app: while a typed figure waits for its preview (300 ms), does the card change shape?
// Şamaxı Bağı, qayit (no holders: «Haradan» hidden), then typing «Say»; samples every 50 ms.
// Usage: node scripts/parity/s3-b11/gate-receipt-app-flicker.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const sample = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); return `${Math.round(c.getBoundingClientRect().height)} from=${[...c.querySelectorAll('label')].some((l) => /^Haradan/.test(l.innerText))} save=${[...c.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Qəbzi yaz').disabled ? 'off' : 'on'} err=${c.querySelector('[role=alert]')?.innerText.trim() ?? '-'}`; });

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
  await p.waitForTimeout(1000);
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('qayit');
  await p.waitForTimeout(800);
  show('before', await sample(p));
  await dialog(p).getByLabel(/^Say/).focus();
  const out = [];
  await p.keyboard.type('12', { delay: 120 });
  for (let i = 0; i < 10; i += 1) { out.push(await sample(p)); await p.waitForTimeout(50); }
  show('typing samples', out);
} finally {
  await browser.close();
}
