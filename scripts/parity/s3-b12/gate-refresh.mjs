// S3 B12a gate, app: B-12, after a parcel write the KPI row and the fruit group totals read again. Archives the
// orchard's «1-ci» parcel from its detail, then restores it from the archive section (summary, «Geri qaytar», confirm),
// reading the KPI row and the group header texts at each step. The writes land in this throw-away browser context's
// MSW db only.
// Usage: node scripts/parity/s3-b12/gate-refresh.mjs [width] [farm]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const farm = process.argv[3] ?? 'Quba Bağı';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const read = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main') ?? document.body;
    const vis = (e) => e.offsetParent !== null;
    const kpi = [...main.querySelectorAll('div')].find((d) => vis(d) && getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText));
    const heads = [...main.querySelectorAll('th, h3')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => / · /.test(t));
    const archive = [...main.querySelectorAll('summary')].map((s) => s.innerText.replace(/\s+/g, ' ').trim());
    return { kpi: kpi?.innerText.replace(/\s+/g, ' ').trim() ?? null, heads, archive };
  });
try {
  const p = await openApp(browser, '/orchards', width);
  await p.waitForTimeout(1500);
  if (farm !== 'Quba Bağı') {
    await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await p.waitForTimeout(300);
    await p.getByText(farm, { exact: true }).last().click();
    await p.waitForTimeout(1500);
  }
  show('before', await read(p));
  // Archive the first parcel of the list from its detail («Sil» -> «Arxivə göndər»), back on the list.
  await p.locator('main tbody tr a', { hasText: /1-ci (kvartal|parsel)/ }).first().click();
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Sil' }).first().click();
  await p.waitForTimeout(400);
  await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
  await p.waitForTimeout(2500);
  show('after archive (url ' + new URL(p.url()).pathname + ')', await read(p));
  const summary = p.locator('main summary').first();
  if (!(await summary.count())) {
    show('restore', 'no archive section on this orchard');
  } else {
    await summary.click();
    await p.waitForTimeout(300);
    const rowText = await p.locator('main details li, main details tr').first().innerText().catch(() => '');
    show('restoring', rowText.replace(/\s+/g, ' ').trim());
    await p.locator('main details').getByRole('button', { name: 'Geri qaytar' }).first().click();
    await p.waitForTimeout(300);
    await p.getByRole('dialog').getByRole('button', { name: 'Geri qaytar' }).click();
    await p.waitForTimeout(2000);
    show('after', await read(p));
  }
} finally {
  await browser.close();
}
