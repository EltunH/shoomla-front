// Gate FW-19 group, land-ledger-scroll (owner Q104 b): the ledger scroll box at one or more widths for one login.
// Box overflow-x / overflow-y, client / scroll width and height (a vertical scroll would be a side effect of
// overflow-x:auto), every [role=row] width, every direct child of the table that is not a row group (captions,
// «more» rows) and its width, the paging button's box against the visible box, the last column after scrolling,
// the document width, and the phone list below the breakpoint. Read-only.
// Usage: node scripts/parity/fw19-gate/ledger-scroll.mjs <login> <width ...>
import { chromium, openApp } from '../proto.mjs';

const login = process.argv[2];
const widths = process.argv.slice(3).map(Number);
const browser = await chromium.launch();
try {
  for (const width of widths) {
    const p = await openApp(browser, '/orchards', width, 900, login);
    await p.waitForTimeout(3500);
    const out = await p.evaluate(() => {
      const r = (e) => e.getBoundingClientRect();
      const tables = [...document.querySelectorAll('main [role=table]')].filter((t) => t.offsetParent);
      if (!tables.length) {
        const cards = document.querySelectorAll('main a[href*="/orchards/"]').length;
        return `no visible ledger; kvartal links ${cards}; document ${document.documentElement.scrollWidth} / ${innerWidth}`;
      }
      return tables
        .map((table) => {
          const box = table.parentElement;
          const cs = getComputedStyle(box);
          const rows = [...table.querySelectorAll('[role=row]')];
          const widthsSet = [...new Set(rows.map((x) => Math.round(r(x).width)))];
          const others = [...table.querySelectorAll('[role=rowgroup] > :not([role=row])')].map(
            (x) => `${x.tagName.toLowerCase()} «${x.innerText.trim().slice(0, 30)}» w${Math.round(r(x).width)}`,
          );
          const more = [...table.querySelectorAll('button')].filter((b) => /daha|göstər|more/i.test(b.innerText));
          const b = r(box);
          const moreTxt = more
            .map((m) => `«${m.innerText.trim()}» x ${Math.round(r(m).left)}-${Math.round(r(m).right)} (box ${Math.round(b.left)}-${Math.round(b.right)})`)
            .join('; ');
          const before = `box x ${cs.overflowX} y ${cs.overflowY} client ${box.clientWidth}x${box.clientHeight} scroll ${box.scrollWidth}x${box.scrollHeight} | rows ${rows.length} widths ${JSON.stringify(widthsSet)} | non-row children ${JSON.stringify(others.slice(0, 4))} | more ${moreTxt || 'none'}`;
          box.scrollLeft = box.scrollWidth;
          const head = rows[0];
          const heads = [...head.querySelectorAll('[role=columnheader]')];
          const lastHead = heads[heads.length - 1] ?? heads[0];
          const lastRow = rows[rows.length - 1];
          const lastCell = lastRow.lastElementChild;
          const after = `after scroll left ${Math.round(box.scrollLeft)}: last th «${lastHead.textContent.trim()}» right ${Math.round(r(lastHead).right)}, last row cell right ${Math.round(r(lastCell).right)}, box right ${Math.round(b.right)}`;
          box.scrollLeft = 0;
          return `${before}\n    ${after}`;
        })
        .join('\n    ') + `\n    document ${document.documentElement.scrollWidth} / ${innerWidth}`;
    });
    console.log(`${login} ${width}: ${out}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
