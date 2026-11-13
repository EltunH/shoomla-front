// S3 B4 on the prototype (owner data): Materiallar & Anbar — M-07 the value strip's «qiymətsiz partiya» count and the
// unpriced banner's count; M-08 the «Yararsız» group: material rows and their location rows (place, price, qty).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b4/proto.mjs [width] [farm]
import { chromium, openFin, finFarm, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const farm = process.argv[3] ?? 'Quba Bağı';
const browser = await chromium.launch();
const p = await openFin(browser, width, { noNav: true });
await finFarm(p, farm);
if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click();
await p.waitForTimeout(1200);

const textOf = (re) =>
  p.evaluate((src) => {
    const re = new RegExp(src);
    const el = [...document.querySelectorAll('div, span')].filter((e) => e.offsetParent && re.test(e.innerText.trim())).at(-1);
    if (!el) return null;
    const c = getComputedStyle(el);
    return { text: el.innerText.trim().replace(/\n/g, ' | '), fs: c.fontSize, color: c.color };
  }, re.source);
show('M7-1 strip', await textOf(/qiymətli partiya/));
show('M7-2 banner', await textOf(/material qeydinin alış qiyməti yoxdur/));

// The Yararsız state card filters the list to that group.
await p.getByText('Yararsız', { exact: true }).first().click().catch((e) => console.log('card click', e.message));
await p.waitForTimeout(800);
show('M8-0 view text', (await p.locator('.agri-view').filter({ visible: true }).first().innerText()).split(/\r?\n/).filter(Boolean).slice(0, 60));
const rows = await p.evaluate(() => {
  const view = [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent);
  const out = [];
  for (const row of view.querySelectorAll('div')) {
    const c = getComputedStyle(row);
    if (c.paddingLeft === '48px' && row.offsetParent) {
      const cells = [...row.children].map((k) => {
        const s = getComputedStyle(k);
        return `${k.innerText.trim()} [${s.fontSize}/${s.fontWeight} ${s.color} w${Math.round(k.getBoundingClientRect().width)}]`;
      });
      out.push(cells);
    }
  }
  return out;
});
show('M8-1 Yararsız location rows', rows);
show('M8-2 group heads', await p.evaluate(() => [...document.querySelectorAll('.agri-view div')].filter((d) => d.offsetParent && /^\d+ yer$/.test(d.innerText.trim())).map((d) => d.parentElement.innerText.replace(/\n/g, ' | '))));
// Open every collapsed material row of the group.
for (const name of ['Parsinka (stolba)', 'Ana xətt turba (160-lıq)']) {
  await p.locator('.agri-view').getByText(name, { exact: true }).last().click().catch((e) => console.log('expand', e.message));
  await p.waitForTimeout(300);
}
await p.waitForTimeout(500);
show('M8-3 location rows after expanding', await p.evaluate(() => [...document.querySelectorAll('.agri-view div')].filter((d) => d.offsetParent && getComputedStyle(d).paddingLeft === '48px').map((d) => d.innerText.replace(/\n/g, ' | '))));
await browser.close();
