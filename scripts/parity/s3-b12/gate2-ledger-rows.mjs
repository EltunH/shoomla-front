// Gate F-B12-2 round 2: every row of the framed desktop ledger at any width >= 820 (ledger-geo.mjs switches to the
// phone card below 960), relative to the panel top: y, height, top / bottom border, first text. Shows which row makes a
// panel height differ between the two sides at a narrow desktop width. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate2-ledger-rows.mjs proto|app width [farm|login]
//   proto: third argument is the farm (default «QA-SEZON»); app: the login (default sezon@shoomla.az)
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1024);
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
  const out = await p.evaluate(() => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const vis = (e) => e.offsetParent !== null;
    const head = [...document.querySelectorAll('main *')]
      .filter((e) => vis(e) && /Meyvə · Sort/i.test(e.innerText) && /Suvarma/i.test(e.innerText) && !/Ümumi sahə/.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length)[0];
    let box = head;
    while (box && getComputedStyle(box).borderTopWidth === '0px') box = box.parentElement;
    const top = box.getBoundingClientRect().y;
    const rows = box.querySelector('[role="table"]')
      ? [...box.querySelectorAll('[role="row"]')]
      : [...box.querySelectorAll(':scope > *, :scope > * > *')].filter(
          (e) => getComputedStyle(e).display !== 'contents' && e.parentElement && (e.parentElement === box || getComputedStyle(e.parentElement).display === 'contents'),
        );
    return [`panel w ${r1(box.getBoundingClientRect().width)} h ${r1(box.getBoundingClientRect().height)}`].concat(
      rows.filter(vis).map((e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return `${r1(r.y - top)} h${r1(r.height)} bt${s.borderTopWidth} bb${s.borderBottomWidth} ${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 50)}`;
      }),
    );
  });
  console.log(`${side} ${width}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
