// Gate F-B12-2: the first parcel row of the desktop ledger before and while the pointer is on it (background, cursor of
// the row and of the label), the caret cell box, and the role's last header cell. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-ledger-hover.mjs proto|app [width] [farm|login]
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
  const read = () =>
    p.evaluate(() => {
      const label = [...document.querySelectorAll('main *')].find(
        (e) => e.offsetParent && e.children.length === 0 && /^\d+-(ci|cı|cu|cü) (kvartal|parsel)$/.test(e.textContent.trim()),
      );
      let row = label;
      while (row && getComputedStyle(row).display !== 'grid') row = row.parentElement;
      const caret = row.lastElementChild.getBoundingClientRect();
      const s = getComputedStyle(row);
      return `row bg ${s.backgroundColor} cursor ${s.cursor} | label cursor ${getComputedStyle(label).cursor} | caret cell ${Math.round(caret.x)} ${Math.round(caret.width)}x${Math.round(caret.height)} svg ${row.lastElementChild.querySelector('svg') ? 'yes' : 'no'}`;
    });
  console.log(`${side} ${width} ${process.argv[4] ?? ''}\n  rest  ${await read()}`);
  const box = await p.evaluate(() => {
    const label = [...document.querySelectorAll('main *')].find(
      (e) => e.offsetParent && e.children.length === 0 && /^\d+-(ci|cı|cu|cü) (kvartal|parsel)$/.test(e.textContent.trim()),
    );
    let row = label;
    while (row && getComputedStyle(row).display !== 'grid') row = row.parentElement;
    const r = row.getBoundingClientRect();
    return { x: r.x + r.width * 0.6, y: r.y + r.height / 2 };
  });
  await p.mouse.move(box.x, box.y);
  await p.waitForTimeout(300);
  console.log(`  hover ${await read()}`);
} finally {
  await browser.close();
}
