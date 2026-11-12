// Gate F-B12-2 B-12: long parcel name, long sort list, long irrigation text in the first desktop ledger row. The texts are
// replaced in the page DOM only (not in data), then per cell: own box vs its track, scrollWidth > clientWidth
// (clipped), text-overflow, white-space, and the row height. Read-only for the repo.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-ledger-long.mjs proto|app [width] [farm|login]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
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
  const out = await p.evaluate(() => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const label = [...document.querySelectorAll('main *')].find(
      (e) => e.offsetParent && e.children.length === 0 && /^\d+-(ci|cı|cu|cü) (kvartal|parsel)$/.test(e.textContent.trim()),
    );
    let row = label;
    while (row && getComputedStyle(row).display !== 'grid') row = row.parentElement;
    const cells = [...row.children];
    label.textContent = 'Çox uzun adlı kvartal Böyük Şimal yamacı 123-cü';
    const sortLine = cells[1].querySelector('span, div');
    const sortLeaf = [...sortLine.childNodes].reverse().find((n) => n.nodeType === 3 || (n.nodeType === 1 && n.children.length === 0 && !/·/.test(n.textContent)));
    sortLeaf.textContent = ' Golden Delicious, Fuji, Gala, Ağ Sinap, Rozblov, Qırmızı Delicious';
    const irr = cells[6].children.length ? cells[6].querySelector('*:not(:has(*))') ?? cells[6] : cells[6];
    irr.textContent = 'Su çəni (traktor) və damla qarışıq';
    // The element that clips: the leaf or its nearest ancestor inside the cell with text-overflow ellipsis.
    const clipper = (e, cell) => { let a = e; while (a !== cell && getComputedStyle(a).textOverflow !== 'ellipsis') a = a.parentElement; return getComputedStyle(a).textOverflow === 'ellipsis' ? a : e; };
    const info = (leaf, track) => {
      const e = clipper(leaf, track);
      const s = getComputedStyle(e);
      const b = e.getBoundingClientRect();
      const t = track.getBoundingClientRect();
      return `box ${r1(b.x)}..${r1(b.right)} track ${r1(t.x)}..${r1(t.right)} clipped ${e.scrollWidth > e.clientWidth} ${s.textOverflow} ${s.whiteSpace} h ${r1(b.height)}`;
    };
    const rr = row.getBoundingClientRect();
    return [
      `name: ${info(label, cells[0])}`,
      `sorts: ${info(sortLine, cells[1])}`,
      `irrigation: ${info(irr, cells[6])}`,
      `row h ${r1(rr.height)}`,
    ];
  });
  console.log(`${side} ${width}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
