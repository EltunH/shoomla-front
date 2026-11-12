// Gate F-B12-2 round 2 (G-1, G-3): the ledger header's last (caret) cell for one role, prototype or app: its box,
// position, text, child markup, and where its sr-only child sits (box, clipped by which ancestor); plus document
// scrollWidth. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate2-caret-head.mjs proto|app width [farm|login]
//   proto: third argument is the farm (default «QA-SEZON»); app: the login (default sezon@shoomla.az)
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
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
    const head = [...document.querySelectorAll('main *')]
      .filter((e) => e.offsetParent && e.children.length >= 7 && /Suvarma/i.test(e.innerText) && /Cərgə/i.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length)[0];
    if (!head) return 'no ledger header visible';
    const cell = head.lastElementChild;
    const b = cell.getBoundingClientRect();
    const lines = [
      `doc scrollWidth ${document.documentElement.scrollWidth} vw ${innerWidth}`,
      `caret header <${cell.tagName.toLowerCase()} role=${cell.getAttribute('role')}> ${r1(b.x)} ${r1(b.width)}x${r1(b.height)} position ${getComputedStyle(cell).position} text "${cell.textContent}" html ${cell.innerHTML.slice(0, 120) || '(empty)'}`,
      `columnheaders ${head.querySelectorAll('[role="columnheader"]').length || head.children.length}`,
    ];
    const sr = cell.querySelector('.sr-only');
    if (sr) {
      const s = sr.getBoundingClientRect();
      let clip = sr.parentElement;
      while (clip && getComputedStyle(clip).overflowX === 'visible') clip = clip.parentElement;
      lines.push(`sr-only "${sr.textContent}" at ${r1(s.x)}..${r1(s.right)} offsetParent <${sr.offsetParent?.tagName.toLowerCase()} role=${sr.offsetParent?.getAttribute('role')}> first clip <${clip?.tagName.toLowerCase()}> right ${r1(clip?.getBoundingClientRect().right)}`);
    }
    return lines.join('\n  ');
  });
  console.log(`${side} ${width} ${process.argv[4] ?? ''}\n  ${out}`);
} finally {
  await browser.close();
}
