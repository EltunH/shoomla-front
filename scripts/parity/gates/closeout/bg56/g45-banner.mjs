// Closeout BG6 G-45: the view-only role banner (`common.readOnlyRole`) in every module that shows it, for baxis@ (a
// Viewer on Quba), measured as the gate's banner.mjs did: box, padding, border, background, text size / colour, icon,
// the gap to the element above and below, overflow. Prototype P:285-286 (live in bg6/r2/out/banner-*.txt): 984x35 at
// 1280 (362x50 at 390), padding 9px 12px, border #e2e8f0, text #475569, eye icon 15px, 16px under the header.
// Usage: node scripts/parity/gates/closeout/bg56/g45-banner.mjs <width> > scripts/parity/gates/closeout/bg56/out/g45-<tag>-<width>.txt
import { launch } from '../../bg6/lock.mjs';
import { go, open, pickFarm, show, tr, wait } from '../../bg6/D/dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const BANNER = tr('common.readOnlyRole');
const ROUTES = [
  '/orchards',
  '/orchards/f1k4',
  '/plantings',
  '/field-work',
  '/materials',
  '/finance',
  '/irrigation',
  '/registry/products',
  '/registry/customers',
];
const t0 = Date.now();
const measure = (p, text) =>
  p.evaluate((text) => {
    const span = [...document.querySelectorAll('span, p, div')].find(
      (e) => e.childElementCount === 0 && e.innerText?.trim().startsWith(text) && e.getClientRects().length,
    );
    let box = span;
    while (box && getComputedStyle(box).borderTopWidth === '0px') box = box.parentElement;
    if (!box) return { banner: null };
    const r = box.getBoundingClientRect();
    const s = getComputedStyle(box);
    const prev = box.previousElementSibling?.getBoundingClientRect();
    const next = box.nextElementSibling?.getBoundingClientRect();
    const header = document.querySelector('main h1')?.getBoundingClientRect();
    const icon = box.querySelector('svg');
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      pad: s.padding,
      border: `${s.borderTopWidth} ${s.borderTopColor}`,
      bg: s.backgroundColor,
      radius: s.borderTopLeftRadius,
      align: s.alignItems,
      font: `${getComputedStyle(span).fontSize} ${getComputedStyle(span).lineHeight} ${getComputedStyle(span).color}`,
      icon: icon ? `${Math.round(icon.getBoundingClientRect().width)} ${getComputedStyle(icon).color}` : null,
      above: prev ? Math.round(r.top - prev.bottom) : null,
      belowH1: header ? Math.round(r.top - header.bottom) : null,
      below: next ? Math.round(next.top - r.bottom) : null,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  }, text);

const browser = await launch();
try {
  const { context, page: p } = await open(browser, { email: 'baxis@shoomla.az', path: '/finance', width });
  await pickFarm(p, 'Quba Bağı');
  for (const route of ROUTES) {
    try {
      await go(p, route);
      await wait(p, 900);
      show(`${width} ${route}`, await measure(p, BANNER));
    } catch (e) {
      show(`${width} ${route} FAILED`, String(e).split('\n')[0]);
    }
  }
  await context.close();
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
