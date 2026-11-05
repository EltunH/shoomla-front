// Gate A3-SZ S1 round 2 (G-1 rest): the card on a short viewport: card height, what scrolls, and where the title and
// the buttons are after scrolling to the end.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/r2-scroll.mjs [proto|app] [width] [height]
import { chromium } from './lib.mjs';
import { open, openClose, pendingWork, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 390);
const height = Number(process.argv[4] ?? 600);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width, { mutate: pendingWork });
  await p.setViewportSize({ width, height });
  await openClose(p);
  const state = () =>
    p.evaluate(() => {
      const vis = (e) => e && e.getClientRects().length > 0;
      const card = document.querySelector('[role="dialog"]') ?? [...document.querySelectorAll('div')].find((e) => e.style.maxWidth === '520px' && vis(e));
      const scrollers = [card, ...card.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY));
      const title = [...card.querySelectorAll('*')].find((e) => /sezonu bağla$/.test(e.innerText?.trim() ?? '') && !e.children.length);
      const save = [...card.querySelectorAll('button')].filter(vis).at(-1);
      const r = (e) => { const b = e.getBoundingClientRect(); return `y${Math.round(b.y)} h${Math.round(b.height)}`; };
      return { card: r(card), scrollers: scrollers.map((e) => `${e.tagName.toLowerCase()} ${e === card ? 'card' : 'inner'} ${e.clientHeight}/${e.scrollHeight}`), title: r(title), save: r(save) };
    });
  show('before scroll', await state());
  await p.evaluate(() => {
    const card = document.querySelector('[role="dialog"]') ?? [...document.querySelectorAll('div')].find((e) => e.style.maxWidth === '520px' && e.getClientRects().length);
    for (const e of [card, ...card.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 99999;
  });
  await p.waitForTimeout(200);
  show('after scroll to end', await state());
} finally {
  await browser.close();
}
