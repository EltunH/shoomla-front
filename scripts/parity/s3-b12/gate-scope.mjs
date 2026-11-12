// S3 B12a gate, app: B-8 Operator has no land module (nav link, direct URL), B-9 «Bütün bağlar» shows the notice and
// no KPI row / group totals. Read-only.
// Usage: node scripts/parity/s3-b12/gate-scope.mjs [width]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const mainText = (p) => p.evaluate(() => (document.querySelector('main') ?? document.body).innerText.replace(/\s+/g, ' ').trim().slice(0, 400));
try {
  const op = await openApp(browser, '/orchards', width, 900, 'operator@shoomla.az');
  await op.waitForTimeout(1500);
  show('operator url', new URL(op.url()).pathname);
  show('operator nav has «Bağlar & Torpaq»', await op.getByRole('link', { name: /Bağlar & Torpaq/ }).count());
  show('operator main', await mainText(op));

  const p = await openApp(browser, '/orchards', width);
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.waitForTimeout(1500);
  show('all farms main', await mainText(p));
} finally {
  await browser.close();
}
