// S3 B13 land «Bütün bağlar» (LND-07), prototype or app, one width. Read-only besides the orchard switcher, the
// archive head and one row click. Prints: header buttons, the blocks of the page in order (y, height, first text),
// every orchard header (box, margins, top border, texts), the archive section (head, rows after opening it), the
// lakes card text, then the first ledger row / card click (what opens: breadcrumb, buttons).
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b13/all-page.mjs proto|app [width] [login]
//   proto: Sahib of the owner data; app: login (default sahib@shoomla.az)
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const login = process.argv[4] ?? 'sahib@shoomla.az';
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v, null, 1)}`);
const browser = await chromium.launch();

const blocks = (p) => p.evaluate(() => {
  const vis = (e) => e.offsetParent !== null;
  let box = document.querySelector('main');
  // Walk down while a node has one visible child, to the level where the page's blocks sit side by side.
  for (;;) {
    const kids = [...box.children].filter(vis);
    if (kids.length === 1) box = kids[0];
    else break;
  }
  const out = [];
  const walk = (node, depth) => {
    for (const e of [...node.children].filter(vis)) {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      const text = (e.innerText ?? '').trim().replace(/\s+/g, ' ');
      out.push(`${'  '.repeat(depth)}${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} mt${s.marginTop} mb${s.marginBottom} ${text.slice(0, 70)}`);
      // One level into wrappers that only group blocks (no border, no background).
      if (depth < 1 && s.borderTopWidth === '0px' && s.backgroundColor === 'rgba(0, 0, 0, 0)' && e.children.length > 1 && r.height > 120) walk(e, depth + 1);
    }
  };
  walk(box, 0);
  return out;
});

const headerButtons = (p) => p.evaluate(() =>
  [...document.querySelectorAll('main button, main a')]
    .filter((e) => e.offsetParent && e.getBoundingClientRect().y < 200)
    .map((e) => {
      const r = e.getBoundingClientRect();
      return `${(e.innerText || e.title || '').trim().replace(/\s+/g, ' ')} ${Math.round(r.width)}x${Math.round(r.height)} disabled=${e.disabled === true}`;
    }));

const orchardHeads = (p) => p.evaluate(() => {
  const out = [];
  for (const e of document.querySelectorAll('main span')) {
    if (!e.offsetParent || e.children.length) continue;
    const cs = getComputedStyle(e);
    if (cs.fontWeight !== '800' || cs.color !== 'rgb(21, 128, 61)') continue;
    let row = e.parentElement;
    while (row && getComputedStyle(row).backgroundColor === 'rgba(0, 0, 0, 0)') row = row.parentElement;
    const r = row.getBoundingClientRect();
    const s = getComputedStyle(row);
    out.push(`${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} bt ${s.borderTopWidth} ${s.borderTopColor} m ${s.margin} pad ${s.padding} bg ${s.backgroundColor} r ${s.borderRadius} | name ${cs.fontSize} | ${row.innerText.trim().replace(/\s+/g, ' ')}`);
  }
  return out;
});

const section = (p, re) => p.evaluate((src) => {
  const re = new RegExp(src);
  const hit = [...document.querySelectorAll('main *')]
    .filter((e) => e.offsetParent && re.test(e.innerText ?? ''))
    .sort((a, b) => a.innerText.length - b.innerText.length)[0];
  if (!hit) return null;
  let box = hit;
  while (box && getComputedStyle(box).borderTopWidth === '0px') box = box.parentElement;
  const r = box.getBoundingClientRect();
  return { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, text: box.innerText.trim().split('\n').map((t) => t.trim()).filter(Boolean) };
}, re.source);

try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText('Bütün bağlar', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, login);
    await p.waitForTimeout(1200);
    await p.locator('header button').filter({ hasText: /Bağ/ }).first().click();
    await p.waitForTimeout(400);
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await p.waitForTimeout(1500);
  }
  show('header buttons', await headerButtons(p));
  show('blocks', await blocks(p));
  show('orchard heads', await orchardHeads(p));
  show('archive closed', await section(p, /^.{0,3}Arxiv/));
  const head = p.locator('main button, main summary').filter({ hasText: /Arxiv/ }).first();
  if (await head.count()) {
    await head.click();
    await p.waitForTimeout(400);
    show('archive open', await section(p, /^.{0,3}Arxiv/));
  }
  show('lakes', await section(p, /^Göllər & Suvarma/));
  show('scrollWidth', await p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth}`));
  // First parcel of the ledger: what a click opens.
  const first = p.locator('main').getByText(/^1-ci (kvartal|parsel)$/).first();
  await first.click();
  await p.waitForTimeout(1200);
  show('after row click url', p.url().replace(/^https?:\/\/[^/]+/, ''));
  show('after row click buttons', await headerButtons(p));
  show('after row click top', (await p.evaluate(() => document.querySelector('main').innerText)).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 24));
} finally {
  await browser.close();
}
