// A3-PD D3 gate round 1: computed styles and boxes of every element of the «Cərgələr» block, both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/measure.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { clickBtn, d, fill, pickRange, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const measure = (p) =>
  d(p, side).evaluate((root) => {
    const vis = (e) => e && e.offsetParent !== null;
    const box = (e, ...k) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      for (const x of k) o[x] = c[x];
      return o;
    };
    const IN = ['borderTopWidth', 'borderTopColor', 'borderTopLeftRadius', 'paddingTop', 'paddingLeft', 'fontSize', 'backgroundColor', 'color'];
    const froms = [...root.querySelectorAll('input')].filter((i) => vis(i) && i.placeholder === 'başlanğıc');
    const label = [...root.querySelectorAll('label, legend')].find((l) => vis(l) && l.innerText.trim().startsWith('Cərgələr'));
    const labelParts = label ? [label, ...label.querySelectorAll('span')].map((e) => ({ t: e.innerText.trim().slice(0, 40), ...box(e, 'fontSize', 'fontWeight', 'color', 'marginBottom') })) : null;
    const lines = froms.map((from) => {
      const line = from.parentElement;
      const block = line.parentElement;
      const [, to, tpr] = line.querySelectorAll('input');
      const spans = [...line.children].filter((e) => e.tagName === 'SPAN');
      const trash = [...line.querySelectorAll('button')].find(vis);
      const warn = [...block.children].find((e) => vis(e) && /Son cərgə/.test(e.innerText));
      const warnText = warn && [...warn.querySelectorAll('span')].find((s) => /Son cərgə/.test(s.innerText));
      const diffLine = [...block.children].find((e) => vis(e) && e.querySelector('button') && /fərqləndir/.test(e.innerText));
      const toggle = diffLine?.querySelector('button');
      const diffIns = diffLine ? [...diffLine.querySelectorAll('input')].filter(vis) : [];
      return {
        block: box(block, 'rowGap'),
        line: box(line, 'columnGap'),
        from: box(from, ...IN),
        to: box(to, ...IN),
        tpr: box(tpr, ...IN),
        dash: box(spans[0], 'fontSize', 'color'),
        dot: box(spans[1], 'fontSize', 'color'),
        trash: trash ? { ...box(trash, 'borderTopColor', 'borderTopLeftRadius', 'backgroundColor', 'cursor'), icon: box(trash.querySelector('svg'), 'color') } : null,
        warn: warn ? { ...box(warn, 'paddingLeft', 'columnGap'), icon: box(warn.querySelector('svg'), 'color'), text: box(warnText, 'fontSize', 'fontWeight', 'color') } : null,
        diffLine: diffLine ? box(diffLine, 'columnGap', 'paddingLeft', 'flexWrap') : null,
        toggle: box(toggle, 'fontSize', 'fontWeight', 'color', 'paddingTop', 'backgroundColor', 'cursor'),
        diffIns: diffIns.map((i) => ({ ph: i.placeholder || i.type, ...box(i, ...IN), wrapW: Math.round(i.parentElement.getBoundingClientRect().width) })),
      };
    });
    const add = [...root.querySelectorAll('button')].find((b) => vis(b) && /İnterval əlavə et/.test(b.innerText));
    const help = [...root.querySelectorAll('div, p')].find((e) => vis(e) && e.innerText.trim().startsWith('Yaşıl xana'));
    const axis = [...root.querySelectorAll('div, p')].findLast((e) => vis(e) && /^cərgə 1\s*cərgə \d+$/.test(e.innerText.trim()));
    const bar = axis?.previousElementSibling;
    return {
      labelParts,
      lines,
      add: add ? { ...box(add, 'borderTopStyle', 'borderTopColor', 'borderTopLeftRadius', 'paddingTop', 'fontSize', 'fontWeight', 'color', 'marginTop', 'columnGap', 'backgroundColor'), icon: box(add.querySelector('svg')) } : null,
      help: help ? { ...box(help, 'fontSize', 'color', 'lineHeight', 'marginTop'), b: [...help.querySelectorAll('b')].map((b) => box(b, 'color', 'fontWeight')) } : null,
      bar: box(bar, 'height', 'borderTopLeftRadius', 'borderTopColor', 'borderTopWidth'),
      axis: box(axis, 'fontSize', 'color', 'marginTop', 'justifyContent'),
      page: `${document.documentElement.scrollWidth}/${innerWidth}`,
    };
  });

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, side, 0, '1', '5', '');
  await clickBtn(p, side, /İnterval əlavə et/);
  await fill(p, side, 1, '9', '3');
  await clickBtn(p, side, /sort\/tarix fərqləndir/, 1);
  await pickRange(p, side, 0, 'Digər sort…');
  show(`m ${side} ${width}`, await measure(p));
  // Hover on trash, toggle, add.
  const hov = async (loc, tag) => {
    await loc.hover();
    await p.waitForTimeout(250);
    show(`hover ${tag}`, await loc.evaluate((e) => { const c = getComputedStyle(e); return `${c.backgroundColor} filter=${c.filter} cursor=${c.cursor}`; }));
  };
  const root = d(p, side);
  await hov(root.locator('button').filter({ has: p.locator('svg.lucide-trash-2, svg.lucide-trash2, [data-lucide="trash-2"]') }).first(), 'trash');
  await hov(root.getByRole('button', { name: /sort\/tarix fərqləndir/ }).first(), 'toggle');
  await hov(root.getByRole('button', { name: /İnterval əlavə et/ }), 'add');
} finally {
  await browser.close();
}
