// A3-PD D2 gate round 1: geometry and computed styles of the mode cards and the calc box (head, cells, stock line,
// status chip), NEW mode, rows 1-84, both sides. Usage:
// SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d2/measure.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, show } from '../h.mjs';
import { card, typeRange } from './g.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  await card(p, side, 'Yeni əkin').click();
  await typeRange(p, side, '1', '84');
  await p.waitForTimeout(1200);
  const out = await drawerOf(p, side).evaluate((root) => {
    const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
    const cs = (e, ...k) => { const c = getComputedStyle(e); return k.map((x) => `${x}=${c[x]}`).join(' '); };
    const heads = [...root.querySelectorAll('div, p, h3')].filter((e) => e.innerText?.trim().startsWith('Canlı hesablama'));
    const head = heads.find((e) => e.querySelector(':scope > svg')) ?? heads.at(-1);
    const box = head.parentElement;
    const prev = box.previousElementSibling;
    const svg = head.querySelector('svg');
    const suffix = head.querySelector('span');
    const grid = head.nextElementSibling;
    const labels = [...box.querySelectorAll('div, dt')].filter((e) => /^(Seçilən cərgə|Ağac|Sahə)$/.test(e.innerText?.trim()));
    const stockL = [...box.querySelectorAll('span')].find((e) => /^Anbarda ting/.test(e.innerText?.trim()));
    const stockRow = stockL.parentElement;
    const status = [...box.querySelectorAll('span')].find((e) => e.children.length === 0 && /Çatmır|kifayət/.test(e.innerText));
    const cards = [...root.querySelectorAll('button')].filter((b) => b.offsetParent && /^(Mövcud əkinin qeydi|Yeni əkin)/.test(b.innerText));
    return {
      cards: cards.map((b) => `${r(b)} ${cs(b, 'borderTopWidth', 'borderTopColor', 'backgroundColor', 'fontFamily')}`),
      cardDesc: cards.map((b) => { const d = [...b.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.innerText?.trim()).at(-1); return `${r(d)} ${cs(d, 'fontSize', 'lineHeight', 'marginTop', 'color')}`; }),
      prevSibling: prev ? `${prev.innerText.slice(0, 40).replace(/\n/g, ' ')} gap ${Math.round(box.getBoundingClientRect().y - prev.getBoundingClientRect().bottom)}` : null,
      box: `${r(box)} ${cs(box, 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderTopLeftRadius', 'paddingTop', 'paddingLeft')}`,
      head: `${r(head)} ${cs(head, 'fontSize', 'fontWeight', 'color', 'marginBottom', 'columnGap')}`,
      icon: `${r(svg)} ${cs(svg, 'color')}`,
      suffix: `${cs(suffix, 'fontWeight', 'color')}`,
      grid: `${r(grid)} ${cs(grid, 'gridTemplateColumns', 'columnGap')}`,
      cells: labels.map((l) => `${l.innerText}: ${r(l)} ${cs(l, 'fontSize', 'color')} | ${r(l.nextElementSibling)} ${cs(l.nextElementSibling, 'fontSize', 'fontWeight', 'color', 'marginTop', 'fontVariantNumeric')}`),
      stockRow: `${r(stockRow)} ${cs(stockRow, 'marginTop', 'paddingTop', 'borderTopWidth', 'borderTopColor', 'columnGap')}`,
      stockLabel: `${cs(stockL, 'fontSize', 'color')}`,
      stockValue: `${cs(stockL.nextElementSibling, 'fontSize', 'fontWeight', 'color', 'fontVariantNumeric')}`,
      statusWrap: `${r(status.parentElement)} ${cs(status.parentElement, 'marginTop')}`,
      status: `${r(status)} ${cs(status, 'display', 'fontSize', 'fontWeight', 'paddingTop', 'paddingLeft', 'borderTopLeftRadius', 'backgroundColor', 'color', 'lineHeight')}`,
    };
  });
  for (const [k, v] of Object.entries(out)) show(k, v);
} finally {
  await browser.close();
}
