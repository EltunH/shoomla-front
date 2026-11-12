// F-B12-2: ledger header cells, prototype or app at one width. Per header cell: its track box (x, right), the text's
// own box (x, right, width) and the row height, so a label wider than its track shows. App can switch to English.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/ledger-head.mjs proto|app [width] [login] [en]
//   proto: QA-SEZON; app: login (default sezon@shoomla.az), fourth argument «en» toggles the language first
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
    await p.locator('header .agri-row').getByText('QA-SEZON', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, process.argv[4] ?? 'sezon@shoomla.az');
    if (process.argv[5] === 'en') await p.getByRole('button', { name: /dil|language/i }).first().click();
    await p.waitForTimeout(1200);
  }
  const out = await p.evaluate(() => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const head = [...document.querySelectorAll('main *')]
      .filter((e) => e.offsetParent && e.children.length >= 7 && /Suvarma|Irrigation/i.test(e.innerText) && /Cərgə|Rows/i.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length)[0];
    const hr = head.getBoundingClientRect();
    return [`row y ${r1(hr.y)} h ${r1(hr.height)}`].concat(
      [...head.children].map((cell) => {
        const c = cell.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(cell);
        const t = range.getBoundingClientRect();
        return `${cell.innerText.trim() || '(empty)'} | track ${r1(c.x)}..${r1(c.right)} | text ${r1(t.x)}..${r1(t.right)} w ${r1(t.width)} h ${r1(t.height)}`;
      }),
    );
  });
  console.log(`${side} ${width}${process.argv[5] === 'en' ? ' en' : ''}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
