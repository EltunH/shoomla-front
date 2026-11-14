// S3 B20a / B20b / B20c inventory drafts: how the app behaves today (MSW mock data) for the field-work «İxrac»
// (journal and attendance tab), the land header and the export drawer types `fw`, `tabel`, `kvartal` picked from the
// Materiallar drawer (built S3 B10a). Read-only: never downloads.
// Usage: node scripts/parity/s3-b19/export-app.mjs [width] [email]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/', width, 900, email);
const headerButtons = () =>
  p.evaluate(() => {
    const h = document.querySelector('main h1')?.closest('header, div')?.parentElement;
    return [...(h ?? document).querySelectorAll('button')].filter((b) => b.offsetParent).slice(0, 5).map((b) => {
      const r = b.getBoundingClientRect();
      return `${b.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)}${b.disabled ? ' disabled' : ''}`;
    });
  });
for (const path of ['/field-work', '/orchards']) {
  await p.goto(`http://localhost:5173${path}`);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  show(`${path} url`, new URL(p.url()).pathname);
  show(`${path} header`, await headerButtons());
  const x = p.getByRole('button', { name: 'İxrac', exact: true });
  if (await x.count()) {
    await x.first().hover({ force: true }).catch(() => {});
    await p.waitForTimeout(500);
    show(`${path} İxrac tooltip`, await p.evaluate(() => [...document.querySelectorAll('[role=tooltip]')].map((t) => t.innerText.trim())));
  }
}
await p.goto('http://localhost:5173/materials');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
const mx = p.getByRole('button', { name: 'İxrac', exact: true });
if (await mx.count() && !(await mx.first().isDisabled())) {
  await mx.first().click();
  await p.waitForTimeout(800);
  const sel = p.getByRole('dialog').locator('select').first();
  show('drawer options', await sel.evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`)));
  for (const v of ['fw', 'tabel', 'kvartal']) {
    if (!(await sel.evaluate((s, v) => [...s.options].some((o) => o.value === v), v))) { show(`type ${v}`, 'not offered'); continue; }
    await sel.selectOption(v);
    await p.waitForTimeout(500);
    show(`type ${v}`, await p.getByRole('dialog').evaluate((d) => ({ text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 8), download: [...d.querySelectorAll('button')].filter((b) => /İxrac et/.test(b.innerText)).map((b) => (b.disabled ? 'disabled' : 'enabled')) })));
  }
} else show('materials İxrac', 'absent or disabled');
await browser.close();
