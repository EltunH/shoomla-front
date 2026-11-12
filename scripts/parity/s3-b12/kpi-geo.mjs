// S3 B12a geometry, prototype or app, one width: every KPI card (box, label and value boxes and styles), the split card
// insides (label, bar, both segments, caption: offsets from the card, size, font, colour), the orchard summary and every
// fruit group summary (text, font, letter-spacing, transform, colour, gap to the header's end edge, header height).
// Read-only: no click besides the orchard switcher.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/kpi-geo.mjs proto|app [width] [login] [farm ...]
//   proto: login is ignored (owner); default farms «Quba Bağı» «Şamaxı Bağı» «Test»
//   app: login sahib|menecer|muhasib|aqronom|baxis|yeni; default farms «Quba Bağı» «Şamaxı Bağı» (yeni: «Test Bağı»)
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const login = process.argv[4] ?? 'sahib';
const given = process.argv.slice(5);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function pickProto(p, name) {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
}
async function pickApp(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(1200);
}

const measure = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
    const box = (e, o) => {
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.x - (o?.x ?? 0)), y: Math.round(r.y - (o?.y ?? 0)), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const font = (e) => {
      const c = getComputedStyle(e);
      return `${c.fontSize}/${c.fontWeight} ${c.color} ls:${c.letterSpacing} tt:${c.textTransform} ff-num:${c.fontVariantNumeric}`;
    };
    const leaves = (root) => [...root.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0 && e.textContent.trim());
    const main = document.querySelector('main') ?? document.body;
    const grid = [...main.querySelectorAll('div')].find((d) => vis(d) && getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText));
    let kpi = null;
    if (grid) {
      const g = getComputedStyle(grid);
      kpi = {
        grid: { ...box(grid), cols: g.gridTemplateColumns, gap: g.gap, mb: g.marginBottom },
        cards: [...grid.children].map((card) => {
          const cr = card.getBoundingClientRect();
          const cs = getComputedStyle(card);
          const out = { box: box(card), pad: cs.padding, radius: cs.borderRadius, border: `${cs.borderTopWidth} ${cs.borderTopColor}`, bg: cs.backgroundColor };
          out.texts = leaves(card).map((e) => ({ t: e.textContent.trim(), ...box(e, cr), f: font(e) }));
          const bar = [...card.querySelectorAll('div')].find((d) => getComputedStyle(d).height === '9px');
          if (bar) {
            const bs = getComputedStyle(bar);
            out.bar = { ...box(bar, cr), radius: bs.borderRadius, bg: bs.backgroundColor, mb: bs.marginBottom, overflow: bs.overflow, display: bs.display };
            out.segs = [...bar.children].map((s) => ({ ...box(s, cr), bg: getComputedStyle(s).backgroundColor, style: s.style.width }));
          }
          return out;
        }),
      };
    }
    const sums = leaves(main)
      .filter((e) => /^\d[\d  ]* (kvartal|parsel) · /.test(e.textContent.trim()))
      .map((e) => {
        let h = e.parentElement;
        // The header is the nearest painted ancestor (prototype div, app th / h3).
        while (h && getComputedStyle(h).backgroundColor === 'rgba(0, 0, 0, 0)') h = h.parentElement;
        const hr = h.getBoundingClientRect();
        const er = e.getBoundingClientRect();
        const hc = getComputedStyle(h);
        return {
          t: e.textContent.trim(),
          f: font(e),
          endGap: Math.round(hr.right - er.right),
          top: Math.round(er.top - hr.top),
          w: Math.round(er.width),
          h: Math.round(er.height),
          head: `${Math.round(hr.width)}x${Math.round(hr.height)} bg:${hc.backgroundColor} pad:${hc.padding}`,
        };
      });
    return { kpi, sums };
  });

try {
  let p;
  let farms;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    farms = given.length ? given : ['Quba Bağı', 'Şamaxı Bağı', 'Test'];
  } else {
    p = await openApp(browser, '/orchards', width, 900, `${login}@shoomla.az`);
    await p.waitForTimeout(1500);
    farms = given.length ? given : login === 'yeni' ? ['Test Bağı'] : ['Quba Bağı', 'Şamaxı Bağı'];
  }
  for (const [i, farm] of farms.entries()) {
    if (side === 'proto') await pickProto(p, farm);
    else if (i > 0) await pickApp(p, farm);
    show(`${side} ${width} ${side === 'app' ? login + ' ' : ''}${farm}`, await measure(p));
  }
} finally {
  await browser.close();
}
