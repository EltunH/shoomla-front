// Group RC pre-gate, item 8: why the phone base card is 90 high in the app and 88 in the prototype. Measures, at 390, the
// «Quruma» card of «İtki səbəbləri» (a base row) on both sides: the card box, padding, border, line height of the
// text lines, and every direct child / leaf box, so the extra 2 px can be named (the card switch, Q271 a, or padding).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rcx-card.mjs > <outside the repo>
import { openAs, tab } from './rc1-h.mjs';
import { chromium, show, start, wait } from './rcx-lib.mjs';

const anatomy = (p, sel) => p.evaluate((sel) => {
  const card = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length && /Quruma/.test(e.innerText) && e.innerText.length < 200);
  if (!card) return null;
  const b = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y * 10) / 10} ${Math.round(r.width)}x${Math.round(r.height * 10) / 10}`; };
  const cs = getComputedStyle(card);
  const walk = (e, depth) => [...e.children].flatMap((c) => {
    const s = getComputedStyle(c);
    const own = [...c.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ');
    const line = `${'  '.repeat(depth)}${c.tagName.toLowerCase()}${c.getAttribute('role') ? `[${c.getAttribute('role')}]` : ''} ${b(c)} fs ${s.fontSize} lh ${s.lineHeight} m ${s.margin} p ${s.padding} ${s.display}${own ? ` «${own.slice(0, 30)}»` : ''}`;
    return depth < 3 ? [line, ...walk(c, depth + 1)] : [line];
  });
  return { box: b(card), padding: cs.padding, border: cs.borderTopWidth, display: cs.display, gap: cs.gap, alignItems: cs.alignItems, tree: walk(card, 0) };
}, sel);

const browser = await chromium.launch();
try {
  const a = await start(browser, '/registry/losses', 390);
  await wait(a, 800);
  show('APP card', await anatomy(a, 'main ul[aria-label] > li'));
  const p = await openAs(browser, 390);
  await tab(p, 390, 'losses');
  await wait(p, 600);
  show('PROTO card', await anatomy(p, 'main div[style*="cursor: pointer"]'));
} finally {
  await browser.close();
}
