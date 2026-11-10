// S3 B4 gate round 1 (prototype, owner data): the bulk price dialog rows against the banner count, the Yararsız
// location rows measured (label / price / qty widths) at the given width, and the «Bütün bağlar» figures.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b4/gate-proto.mjs [width] [farm]
import { chromium, openFin, finFarm, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const farm = process.argv[3] ?? 'Quba Bağı';
const browser = await chromium.launch();
const p = await openFin(browser, width, { noNav: true });
await finFarm(p, farm);
if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click();
await p.waitForTimeout(1200);
const txt = (re) => p.evaluate((src) => [...document.querySelectorAll('div, span')].filter((e) => e.offsetParent && new RegExp(src).test(e.innerText.trim()) && e.children.length === 0).map((e) => e.innerText.trim()).at(-1) ?? null, re.source);
show('G1 strip / banner', [await txt(/qiymətli partiya/), await txt(/alış qiyməti yoxdur/)]);
const btn = p.getByText('Toplu qiymət ver', { exact: true });
if (await btn.count()) {
  await btn.first().click();
  await p.waitForTimeout(700);
  const rows = await p.evaluate(() => {
    const inputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent && i.placeholder === '0.00');
    return inputs.map((i) => i.parentElement.innerText.replace(/\n/g, ' · '));
  });
  show('G2 dialog rows', { n: rows.length, rows });
  await p.getByText('Bağla', { exact: true }).last().click().catch(() => {});
  await p.waitForTimeout(400);
}
await p.getByText('Yararsız', { exact: true }).first().click();
await p.waitForTimeout(600);
for (const name of ['Parsinka (stolba)', 'Ana xətt turba (160-lıq)']) {
  await p.locator('.agri-view').getByText(name, { exact: true }).last().click().catch(() => {});
  await p.waitForTimeout(300);
}
show('G3 Yararsız rows measured', await p.evaluate(() => [...document.querySelectorAll('.agri-view div')].filter((d) => d.offsetParent && getComputedStyle(d).paddingLeft === '48px').map((d) => [...d.children].map((k) => { const r = k.getBoundingClientRect(); const c = getComputedStyle(k); return `${k.innerText.trim()} [${c.fontSize}/${c.fontWeight} w${Math.round(r.width)} h${Math.round(r.height)}]`; }).join(' | '))));
show('G4 material rows', await p.evaluate(() => [...document.querySelectorAll('.agri-view .agri-row')].filter((d) => d.offsetParent).map((d) => d.innerText.replace(/\n/g, ' · '))));
// Search on a Ziyan label part: the rows the prototype keeps.
const search = p.locator('input[placeholder*="axtar"]').first();
for (const q of ['yolda', 'anbar', 'sahə']) {
  await search.fill(q);
  await search.press('Tab');
  await p.waitForTimeout(500);
  show(`G5 search «${q}»`, await p.evaluate(() => [...document.querySelectorAll('.agri-view div')].filter((d) => d.offsetParent && (getComputedStyle(d).paddingLeft === '48px' || d.classList.contains('agri-row'))).map((d) => d.innerText.replace(/\n/g, ' · '))));
}
await browser.close();
