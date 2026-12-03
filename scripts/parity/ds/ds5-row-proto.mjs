// Group DS slice DS5: the «Son əməliyyatlar» row height parts in the prototype (a row measured 45 there, 43 in the app):
// each cell's height, font size and line height, the pill's place, the table's border model. Quba Bağı, read only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ds/ds5-row-proto.mjs [width]
import { chromium, LOGINS, openAs, show } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  show('H first row', await p.evaluate(() => {
    const view = document.querySelector('main div.agri-view');
    const tr = view?.children[4]?.querySelector('tbody tr');
    if (!tr) return null;
    const badge = tr.lastElementChild.querySelector('span') ?? tr.lastElementChild.firstElementChild;
    const r = (el) => Math.round(el.getBoundingClientRect().height * 10) / 10;
    return {
      tr: r(tr),
      tds: [...tr.children].map((td) => `${r(td)} fs ${getComputedStyle(td).fontSize} lh ${getComputedStyle(td).lineHeight} va ${getComputedStyle(td).verticalAlign} ff ${getComputedStyle(td).fontFamily.slice(0, 30)}`),
      badge: `${r(badge)} top ${Math.round((badge.getBoundingClientRect().top - tr.getBoundingClientRect().top) * 10) / 10} lh ${getComputedStyle(badge).lineHeight} disp ${getComputedStyle(badge).display} va ${getComputedStyle(badge).verticalAlign}`,
      collapse: getComputedStyle(tr.closest('table')).borderCollapse,
      table: `${Math.round(tr.closest('table').getBoundingClientRect().width)} layout ${getComputedStyle(tr.closest('table')).tableLayout}`,
      cols: [...tr.closest('table').querySelectorAll('th')].map((th) => `${th.innerText.trim()} ${Math.round(th.getBoundingClientRect().width)} ws ${getComputedStyle(th).whiteSpace}`),
      rows: [...tr.closest('table').querySelectorAll('tbody tr')].map((row) => [...row.children].map((td) => `${td.innerText.trim()} ${Math.round(td.getBoundingClientRect().width)}`).join(' | ')),
      statusTdHtml: tr.lastElementChild.outerHTML.slice(0, 300),
    };
  }));
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
