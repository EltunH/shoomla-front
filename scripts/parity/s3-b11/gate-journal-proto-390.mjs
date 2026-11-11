// Gate S3 B11c (round 1), prototype at 390: the journal table box (P:3127 `table-layout:fixed; min-width:880px`), its
// wrapper and each column width, to compare with the app's 880 table.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-journal-proto-390.mjs [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 390);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(900);
  show(`W ${width}`, await p.evaluate(() => {
    const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /SƏNƏD/.test(x.innerText));
    const r = t.getBoundingClientRect();
    return { table: Math.round(r.width), cssW: getComputedStyle(t).width, minW: getComputedStyle(t).minWidth, layout: getComputedStyle(t).tableLayout, wrap: Math.round(t.parentElement.getBoundingClientRect().width), wrapSW: t.parentElement.scrollWidth, ths: [...t.querySelectorAll('th')].map((th) => Math.round(th.getBoundingClientRect().width)), longestNote: Math.max(...[...t.querySelectorAll('tbody tr')].map((tr) => tr.children[7].scrollWidth)) };
  }));
} finally {
  await browser.close();
}
