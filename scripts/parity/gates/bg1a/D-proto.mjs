// Gate BG1a round 1, checker D: prototype probe of «Materiallar» and «Maliyyə kateqoriyaları» (owner data).
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg1a/D-proto.mjs [width=1280]
import { chromium, openAs, show, wait, view, modal, header, M } from '../../s3-rc/rc56-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const LABEL = { materials: 'Materiallar', categories: 'Maliyyə kateqoriyaları' };
async function tab(p, id) {
  if (width < 960) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption(id);
  else await p.locator('aside div').filter({ hasText: new RegExp(`^${LABEL[id]}$`) }).last().click();
  await wait(p, 700);
}
const cards = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => getComputedStyle(d).borderRadius === '12px' && d.getBoundingClientRect().width > 300 && d.getBoundingClientRect().height < 140).map((d) => `${Math.round(d.getBoundingClientRect().width)}x${Math.round(d.getBoundingClientRect().height)} ${d.innerText.replace(/\n+/g, ' | ')}`));

try {
  const p = await openAs(browser, width);
  for (const id of ['materials', 'categories']) {
    await tab(p, id);
    if (width >= 960) {
      const v = await view(p);
      show(`${id} view`, { n: v.rowCount, th: v.th, rows: v.rows.map((r) => r.cells.join(' ¦ ')) });
    } else show(`${id} cards`, await cards(p));
    show(`${id} header btn`, await header(p).innerText().catch(() => null));
    await header(p).click(); await wait(p, 500);
    const m = await modal(p);
    show(`${id} add modal`, m);
    show(`${id} add selects`, await M(p).last().locator('select').evaluateAll((a) => a.map((s) => [...s.options].map((o) => o.text))));
    const cancel = p.locator('button', { hasText: /^Ləğv et$/ }).last();
    if (await cancel.count()) await cancel.click();
    await wait(p, 300);
  }
} finally {
  await browser.close();
}
