// Gate F-B12-2: colours and borders of every desktop ledger row kind (header, orchard row, first and later fruit group
// header, parcel row, paging row), plus the paging button box and style. One line per row kind, first match. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-ledger-colors.mjs proto|app [width] [farm|login]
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
    const head = [...document.querySelectorAll('main *')]
      .filter((e) => e.offsetParent && e.children.length >= 7 && /Suvarma/i.test(e.innerText) && /Cərgə/i.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length)[0];
    let box = head;
    while (box && getComputedStyle(box).borderTopWidth === '0px') box = box.parentElement;
    const rows = box.querySelector('[role="table"]')
      ? [...box.querySelectorAll('[role="row"]')]
      : [...box.querySelectorAll(':scope > *')];
    const kinds = {};
    rows.forEach((e) => {
      const t = e.innerText.trim();
      const k = e === head ? 'header' : /^(Göstər|Daha)/.test(t) ? 'paging' : /BAĞI/.test(t) && getComputedStyle(e).display !== 'grid' ? (kinds['group first'] ? 'group later' : 'group first') : getComputedStyle(e).display === 'grid' ? 'parcel' : 'orchard';
      if (kinds[k]) return;
      const s = getComputedStyle(e);
      let line = `bg ${s.backgroundColor} | top ${s.borderTopWidth} ${s.borderTopColor} | bottom ${s.borderBottomWidth} ${s.borderBottomColor} | pad ${s.padding}`;
      if (k === 'paging') {
        const b = e.querySelector('button');
        const bs = getComputedStyle(b);
        const r = b.getBoundingClientRect();
        line += ` || button ${r1(r.x)} ${r1(r.width)}x${r1(r.height)} bg ${bs.backgroundColor} border ${bs.borderTopWidth} ${bs.borderTopColor} rad ${bs.borderRadius} ${bs.fontSize}/${bs.fontWeight} ${bs.color} pad ${bs.padding}`;
      }
      kinds[k] = line;
    });
    return Object.entries(kinds).map(([k, v]) => `${k}: ${v}`);
  });
  console.log(`${side} ${width}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
