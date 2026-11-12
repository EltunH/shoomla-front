// F-B12-1 I-6: the empty orchard, block order and the desktop ledger (header row only in the prototype). Prototype
// (owner data, «Test») or app (yeni@, Test Bağı): the y / height of the empty card, the KPI grid, the ledger box and its
// header cells (text, x, width, height, and the text box itself), and every later top-level block of main (first text, y). Read-only.
// A filled orchard for comparison: proto [farm] (default «Test»), app [login] (default yeni@shoomla.az).
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/empty-order-geo.mjs proto|app [width] [farm|login]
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
    await p.locator('header .agri-row').getByText(process.argv[4] ?? 'Test', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, process.argv[4] ?? 'yeni@shoomla.az');
    await p.waitForTimeout(1500);
  }
  const out = await p.evaluate(() => {
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
    };
    const vis = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
    const all = [...document.querySelectorAll('main *')].filter(vis);
    const title = all.find((e) => e.children.length === 0 && /^Bu bağda hələ /.test(e.textContent.trim()));
    let card = title?.parentElement;
    while (card && getComputedStyle(card).borderTopWidth === '0px') card = card.parentElement;
    const grid = all.find((d) => getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText));
    // The ledger header: the element whose text starts with the level-2 column and holds «Meyvə · Sort».
    const head = all
      .filter((e) => /Meyvə · Sort/i.test(e.innerText) && /Suvarma/i.test(e.innerText) && !/Ümumi sahə/.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length || a.querySelectorAll('*').length - b.querySelectorAll('*').length)[0];
    let ledger = head;
    while (ledger && getComputedStyle(ledger).borderTopWidth === '0px') ledger = ledger.parentElement;
    const cells = head
      ? [...head.children].map((c) => {
          const rg = document.createRange();
          rg.selectNodeContents(c);
          const tr = rg.getBoundingClientRect();
          return { t: c.innerText.trim(), ...box(c), align: getComputedStyle(c).textAlign, textX: Math.round(tr.x * 10) / 10, textW: Math.round(tr.width * 10) / 10, textY: Math.round(tr.y * 10) / 10, textH: Math.round(tr.height * 10) / 10 };
        })
      : null;
    const after = [];
    const bottom = ledger ? ledger.getBoundingClientRect().bottom : grid ? grid.getBoundingClientRect().bottom : 0;
    for (const e of all) {
      const r = e.getBoundingClientRect();
      if (r.y >= bottom && r.height > 20 && getComputedStyle(e).borderTopWidth !== '0px' && !after.some((a) => a.el.contains(e)))
        after.push({ el: e, t: e.innerText.trim().split('\n')[0].slice(0, 40), y: Math.round(r.y), h: Math.round(r.height) });
    }
    return {
      card: card ? box(card) : null,
      kpi: grid ? box(grid) : null,
      ledger: ledger ? { ...box(ledger), radius: getComputedStyle(ledger).borderRadius, border: getComputedStyle(ledger).borderTopColor } : null,
      head: head ? { ...box(head), bg: getComputedStyle(head).backgroundColor } : null,
      cells,
      after: after.slice(0, 4).map(({ el, ...rest }) => rest),
    };
  });
  console.log(`${side} ${width}: ${JSON.stringify(out)}`);
} finally {
  await browser.close();
}
