// Gate F-B12-2: the land ledger at one width, prototype or app. Reports the framed panel box, the ledger's own box,
// scrollWidth / clientWidth of every ancestor up to the panel (does the grid overflow, clip or scroll?), the header
// cell tracks and the first parcel row's cell tracks, the document scrollWidth, and the html dir. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-ledger-widths.mjs proto|app width [farm|login] [rtl]
//   proto: third argument is the farm (default «QA-SEZON»); app: the login (default sezon@shoomla.az)
//   rtl (app only): sets <html dir="rtl"> before measuring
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
    if (process.argv[5] === 'rtl') {
      await p.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
      await p.waitForTimeout(300);
    }
  }
  const out = await p.evaluate(() => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const head = [...document.querySelectorAll('main *')]
      .filter((e) => e.offsetParent && e.children.length >= 7 && /Suvarma/i.test(e.innerText) && /Cərgə/i.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length)[0];
    if (!head) return ['no ledger header visible'];
    const lines = [`dir ${document.documentElement.dir || '(none)'} doc scrollWidth ${document.documentElement.scrollWidth} vw ${innerWidth}`];
    const hr = head.getBoundingClientRect();
    lines.push(`header row x ${r1(hr.x)} w ${r1(hr.width)} h ${r1(hr.height)} cols ${getComputedStyle(head).gridTemplateColumns}`);
    lines.push('header cells: ' + [...head.children].map((c) => { const b = c.getBoundingClientRect(); return `${r1(b.x)}..${r1(b.right)}`; }).join(' | '));
    let a = head.parentElement;
    for (let i = 0; a && i < 6; i++, a = a.parentElement) {
      const s = getComputedStyle(a);
      const b = a.getBoundingClientRect();
      lines.push(`  anc ${i} <${a.tagName.toLowerCase()} role=${a.getAttribute('role') ?? ''}> x ${r1(b.x)} w ${r1(b.width)} client ${a.clientWidth} scroll ${a.scrollWidth} overflow ${s.overflowX} border ${s.borderTopWidth} radius ${s.borderTopLeftRadius}`);
      if (s.borderTopWidth !== '0px') break;
    }
    const label = [...document.querySelectorAll('main *')].find(
      (e) => e.offsetParent && e.children.length === 0 && /^\d+-(ci|cı|cu|cü) (kvartal|parsel)$/.test(e.textContent.trim()),
    );
    let row = label;
    while (row && getComputedStyle(row).display !== 'grid') row = row.parentElement;
    if (row) {
      const rr = row.getBoundingClientRect();
      lines.push(`row x ${r1(rr.x)} w ${r1(rr.width)} h ${r1(rr.height)}`);
      lines.push('row cells: ' + [...row.children].map((c) => { const b = c.getBoundingClientRect(); return `${r1(b.x)}..${r1(b.right)}`; }).join(' | '));
    }
    return lines;
  });
  console.log(`${side} ${width}${process.argv[5] === 'rtl' ? ' rtl' : ''}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
