// S3 F1c own live run (docs/inventory/drafts/scope-ziyan-stock-f1c.md I-9): the Ziyan journal and the materials stock
// screens of sezon@ (Sezon Bağı) and teskilat@ («Bütün bağlar»): the first data rows (text + box) and horizontal
// overflow. Read-only.
// Usage: node scripts/parity/s3-f1/scope-screens-app.mjs [width] > out/scope-screens-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const say = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const rows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main tbody tr, main [role=listitem], main li')]
      .filter((x) => x.offsetParent && x.textContent.trim())
      .slice(0, 3)
      .map((x) => {
        const r = x.getBoundingClientRect();
        return `${x.textContent.replace(/\s+/g, ' ').trim().slice(0, 100)} | ${Math.round(r.width)}x${Math.round(r.height)}`;
      }),
  );
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth);

for (const email of ['sezon@shoomla.az', 'teskilat@shoomla.az']) {
  const p = await openApp(browser, '/finance?tab=write-offs', width, 900, email);
  await p.waitForTimeout(2000);
  if (email.startsWith('teskilat')) {
    await p.getByRole('button', { name: /Sezon Bağı/ }).first().click();
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await p.waitForTimeout(1500);
  }
  say(`${email} ziyan rows`, await rows(p));
  say(`${email} ziyan overflowX`, await overflow(p));
  await p.goto('http://localhost:5173/materials');
  await p.waitForTimeout(2000);
  say(`${email} stock rows`, await rows(p));
  say(`${email} stock overflowX`, await overflow(p));
  await p.context().close();
}
await browser.close();
