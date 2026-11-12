// F-B12-2 geometry, prototype or app, one width. Desktop: every row of the land ledger in order (kind guess, first
// text, y, height, top / bottom border widths), so group boundaries and the paging row compare line by line. Phone:
// the first parcel card's box and every child row inside it (text, y relative to the card, height). Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/ledger-geo.mjs proto|app [width] [farm|login] [farm]
//   proto: third argument is the farm (default «QA-SEZON»)
//   app: third argument is the login (default sezon@shoomla.az), fourth the farm name (default the login's first)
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
    if (process.argv[5]) {
      await p.locator('header button').filter({ hasText: /Bağ/ }).first().click();
      await p.waitForTimeout(400);
      await p.getByRole('option', { name: process.argv[5] }).or(p.getByText(process.argv[5], { exact: true })).last().click();
      await p.waitForTimeout(1200);
    }
  }
  const out = await p.evaluate((desk) => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const vis = (e) => e.offsetParent !== null;
    const all = [...document.querySelectorAll('main *')].filter(vis);
    if (desk) {
      const head = all
        .filter((e) => /Meyvə · Sort/i.test(e.innerText) && /Suvarma/i.test(e.innerText) && !/Ümumi sahə/.test(e.innerText))
        .sort((a, b) => a.innerText.length - b.innerText.length)[0];
      let box = head;
      while (box && getComputedStyle(box).borderTopWidth === '0px') box = box.parentElement;
      const rows =
        box.tagName === 'TABLE' || box.querySelector('table, [role="table"]')
          ? [...box.querySelectorAll('tr, [role="row"]')]
          : [...box.querySelectorAll(':scope > *, :scope > * > *')].filter(
              (e) => getComputedStyle(e).display !== 'contents' && e.parentElement && (e.parentElement === box || getComputedStyle(e.parentElement).display === 'contents'),
            );
      return rows.filter(vis).map((e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return `${r1(r.y)} h${r1(r.height)} bt${s.borderTopWidth} bb${s.borderBottomWidth} ${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 40)}`;
      });
    }
    const label = all.find((e) => e.children.length === 0 && /^1-ci /.test(e.textContent.trim()));
    let card = label;
    while (card && getComputedStyle(card).borderTopWidth === '0px') card = card.parentElement;
    const cr = card.getBoundingClientRect();
    const kids = [...card.querySelectorAll('*')].filter((e) => vis(e) && e.parentElement === card || (e.parentElement?.parentElement === card && vis(e)));
    return {
      card: `${r1(cr.x)},${r1(cr.y)} ${r1(cr.width)}x${r1(cr.height)} pad ${getComputedStyle(card).padding}`,
      kids: kids.map((e) => {
        const r = e.getBoundingClientRect();
        return `${e.parentElement === card ? '' : '  '}${r1(r.y - cr.y)} h${r1(r.height)} gap ${getComputedStyle(e).gap} mt ${getComputedStyle(e).marginTop} ${(e.innerText ?? e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)}`;
      }),
    };
  }, width >= 960);
  console.log(`${side} ${width}:`);
  console.log(Array.isArray(out) ? out.join('\n') : `${out.card}\n${out.kids.join('\n')}`);
} finally {
  await browser.close();
}
