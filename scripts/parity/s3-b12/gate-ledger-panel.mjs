// Gate F-B12-2: the framed ledger panel at one width, prototype or app: panel box (y, height), the scroll box inside
// it (offsetHeight - clientHeight = a horizontal scrollbar's height), and the last row's bottom against the panel's.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-ledger-panel.mjs proto|app width [farm|login]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1024);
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
  console.log(`${side} ${width}: ` + await p.evaluate(() => {
    const head = [...document.querySelectorAll('main *')]
      .filter((e) => e.offsetParent && e.children.length >= 7 && /Suvarma/i.test(e.innerText) && /Cərgə/i.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length)[0];
    let panel = head;
    while (panel && getComputedStyle(panel).borderTopWidth === '0px') panel = panel.parentElement;
    const pr = panel.getBoundingClientRect();
    const scrollers = [];
    for (let a = head.parentElement; a && a !== panel.parentElement; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflowX !== 'visible') scrollers.push(`${a.tagName.toLowerCase()} overflow ${s.overflowX} bar ${a.offsetHeight - a.clientHeight - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth)}px`);
    }
    return `panel y ${Math.round(pr.y)} h ${Math.round(pr.height)} | ${scrollers.join(' ; ')}`;
  }));
} finally {
  await browser.close();
}
