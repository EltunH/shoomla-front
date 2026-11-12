// F-B12-2: the first parcel row of the land ledger, element by element (every visible descendant: tag, text, x, y
// relative to the row, width, height, font size / weight, colour, background, radius, padding). Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/ledger-row.mjs proto|app [width] [farm|login] [nth]
//   proto: third argument is the farm (default «QA-SEZON»); app: the login (default sezon@shoomla.az)
//   nth: which parcel row (default 0)
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const nth = Number(process.argv[5] ?? 0);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText(process.argv[4] ?? 'QA-SEZON', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, process.argv[4] ?? 'sezon@shoomla.az');
    await p.waitForTimeout(1200);
  }
  const out = await p.evaluate((nth) => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const labels = [...document.querySelectorAll('main *')].filter(
      (e) => e.offsetParent && e.children.length === 0 && /^\d+-(ci|cı|cu|cü) (kvartal|parsel)$/.test(e.textContent.trim()),
    );
    let row = labels[nth];
    while (row && getComputedStyle(row).display !== 'grid') row = row.parentElement;
    const rr = row.getBoundingClientRect();
    const lines = [`row ${r1(rr.x)},${r1(rr.y)} ${r1(rr.width)}x${r1(rr.height)} pad ${getComputedStyle(row).padding}`];
    const walk = (e, depth) => {
      for (const c of e.children) {
        const r = c.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        const s = getComputedStyle(c);
        const own = [...c.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ');
        lines.push(
          `${'  '.repeat(depth)}${c.tagName.toLowerCase()} "${own.slice(0, 30)}" x ${r1(r.x - rr.x)} y ${r1(r.y - rr.y)} ${r1(r.width)}x${r1(r.height)} f ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} rad ${s.borderRadius} pad ${s.padding}`,
        );
        walk(c, depth + 1);
      }
    };
    walk(row, 0);
    return lines;
  }, nth);
  console.log(`${side} ${width}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
