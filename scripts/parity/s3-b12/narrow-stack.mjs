// F-B12-4 / F-B12-5: the land screen at narrow desktop widths, prototype or app: sidebar width, page scrollWidth, every
// direct block of the screen (y, height, first text) down to the ledger panel, and the orchard row's children.
// Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/narrow-stack.mjs proto|app width [farm|login]
//   [--text=name;fruits;summary]
//   proto: third argument is the farm (default «QA-SEZON»); app: the login (default sezon@shoomla.az)
//   --text: replace the orchard row texts (empty part = keep) before measuring, to compare both sides on one text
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
  const textArg = process.argv.find((a) => a.startsWith('--text='));
  const out = await p.evaluate((appText) => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const vis = (e) => e.offsetParent !== null;
    const txt = (e) => e.innerText.trim().replace(/\s+/g, ' ').slice(0, 60);
    const aside = document.querySelector('aside') ?? [...document.querySelectorAll('nav')].find((n) => n.getBoundingClientRect().height > 300);
    const main = document.querySelector('main');
    const lines = [
      `aside w ${aside ? r1(aside.getBoundingClientRect().width) : 'none'} | doc scrollWidth ${document.documentElement.scrollWidth} | main x ${r1(main.getBoundingClientRect().x)} w ${r1(main.getBoundingClientRect().width)} scrollWidth ${main.scrollWidth}`,
    ];
    const head = [...document.querySelectorAll('main *')]
      .filter((e) => vis(e) && /Meyvə · Sort/i.test(e.innerText) && /Suvarma/i.test(e.innerText) && !/Ümumi sahə/.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length)[0];
    let panel = head;
    while (panel && getComputedStyle(panel).borderTopWidth === '0px') panel = panel.parentElement;
    // Blocks: walk up from the panel; at each level print the earlier siblings.
    const blocks = [];
    for (let node = panel; node && node !== main.parentElement; node = node.parentElement) {
      for (let s = node.previousElementSibling; s; s = s.previousElementSibling) if (vis(s) && s.getBoundingClientRect().height > 0) blocks.push(s);
    }
    blocks.sort((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y);
    for (const b of blocks) {
      const r = b.getBoundingClientRect();
      lines.push(`block y ${r1(r.y)} h ${r1(r.height)} x ${r1(r.x)} w ${r1(r.width)} | ${txt(b)}`);
    }
    const pr = panel.getBoundingClientRect();
    lines.push(`panel y ${r1(pr.y)} h ${r1(pr.height)} x ${r1(pr.x)} w ${r1(pr.width)}`);
    // The orchard row: the first row after the header that holds the summary.
    const rows = panel.querySelector('[role="table"]')
      ? [...panel.querySelectorAll('[role="row"]')]
      : [...panel.querySelectorAll(':scope > *, :scope > * > *')].filter(
          (e) => getComputedStyle(e).display !== 'contents' && e.parentElement && (e.parentElement === panel || getComputedStyle(e.parentElement).display === 'contents'),
        );
    const orchard = rows.filter(vis)[1];
    // Page header (first block inside main): its buttons, to see which one wraps the row.
    const pageHead = blocks.find((b) => main.contains(b));
    if (pageHead) {
      for (const b of pageHead.querySelectorAll('button, a')) {
        if (!vis(b)) continue;
        const r = b.getBoundingClientRect();
        lines.push(`  head control ${r1(r.x)},${r1(r.y)} ${r1(r.width)}x${r1(r.height)} | ${txt(b) || b.getAttribute('aria-label') || b.title}`);
      }
    }
    // What makes the page wider than the window: the elements whose right edge passes it, outermost first.
    const vw = document.documentElement.clientWidth;
    const over = [...document.querySelectorAll('body *')].filter((e) => vis(e) && e.getBoundingClientRect().right > vw + 1);
    for (const e of over.filter((e) => !over.includes(e.parentElement)).slice(0, 6)) {
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      lines.push(`  past the window: <${e.tagName.toLowerCase()}> x ${r1(r.x)} right ${r1(r.right)} y ${r1(r.y)} h ${r1(r.height)} position ${c.position} | ${txt(e)}`);
    }
    if (orchard && appText) {
      // Same texts as the other side, to tell a layout difference from a data difference.
      const spans = [...orchard.querySelectorAll('span')].filter((e) => !e.querySelector('span'));
      appText.forEach((t, i) => { if (spans[i] && t) spans[i].textContent = t; });
    }
    if (orchard) {
      const s = getComputedStyle(orchard);
      const o = orchard.getBoundingClientRect();
      lines.push(`orchard row x ${r1(o.x)} w ${r1(o.width)} h ${r1(o.height)} display ${s.display} wrap ${s.flexWrap} gap ${s.gap} padding ${s.padding}`);
      const leaves = [...orchard.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      for (const e of leaves) {
        const r = e.getBoundingClientRect();
        const c = getComputedStyle(e);
        lines.push(`  ${r1(r.x)},${r1(r.y - o.y)} ${r1(r.width)}x${r1(r.height)} ${c.fontSize}/${c.fontWeight} ws ${c.whiteSpace} shrink ${c.flexShrink} minw ${c.minWidth} | ${txt(e)}`);
      }
    }
    return lines;
  }, textArg ? textArg.slice(7).split(';') : null);
  console.log(`${side} ${width}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
