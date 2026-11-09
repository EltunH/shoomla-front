// S3 B1 gate: the Alacaq / Verəcək — kənar section headers on both sides (I-1, I-2): box of the title, the
// «+ İlkin qalıq» button and the total, relative to the header, and the header height.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b1/gate-header.mjs [width]
import { openFin, show } from '../fin-a/lib.mjs';
import { chromium, openApp } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const measure = (btn) =>
  btn.evaluate((b) => {
    // The header row: the nearest ancestor that also holds the section title.
    let h = b.parentElement;
    while (h && !/kənar tərəflər/.test(h.innerText)) h = h.parentElement;
    const hr = h.getBoundingClientRect();
    const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left - hr.left), Math.round(r.top - hr.top), Math.round(r.width), Math.round(r.height)]; };
    const total = [...b.parentElement.children].find((c) => c !== b && /₼/.test(c.innerText)) ?? b.parentElement.nextElementSibling;
    const title = [...h.querySelectorAll('*')].find((e) => e.children.length <= 2 && /^(Alacaq|Verəcək) — kənar tərəflər/.test(e.innerText.trim()));
    return { header: box(h), title: title ? box(title) : null, button: box(b), total: total ? [total.innerText.trim(), ...box(total)] : null };
  });

const proto = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
for (const label of ['Alacaq — kənar', 'Verəcək — kənar']) {
  await proto.locator('main').getByText(label, { exact: true }).first().click();
  await proto.waitForTimeout(500);
  show(`proto ${label}`, await measure(proto.getByRole('button', { name: '+ İlkin qalıq' }).first()));
}
const app = await openApp(browser, width);
for (const label of ['Alacaq — kənar', 'Verəcək — kənar']) {
  await app.getByRole('button', { name: new RegExp(`^${label}`) }).first().click();
  await app.waitForTimeout(500);
  show(`app ${label}`, await measure(app.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first()));
}
await browser.close();
