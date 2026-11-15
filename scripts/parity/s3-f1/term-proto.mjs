// S3 F1a inventory draft (Q134 sweep): which prototype texts follow the terminology toggle. Runs the prototype twice,
// base terms and `terminology {l2:'Parsel', l3:'Blok'}` (this page's storage only, never the owner file), on Quba Bağı:
// «Bağlar & Torpaq» list, the create wizard (every step), the edit wizard, «Əkmələr» season card, «Sahə işləri» journal
// head / filter / search. Dumps every visible text line with kvartal / seksiya / parsel / blok, per screen.
// Nothing is saved: every wizard is closed with Escape / «Ləğv et». Map: wiki/prototype/Land Orchards Logic.md §3.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-f1/term-proto.mjs [width] > out/term-proto-<width>.txt
import { chromium, openFin, finFarm } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const RX = /kvartal|seksiya|parsel|blok/i;
const browser = await chromium.launch();

const lines = (p) =>
  p.evaluate((src) => {
    const rx = new RegExp(src, 'i');
    const seen = new Set();
    const out = [];
    const take = (s) => {
      const t = s.replace(/\s+/g, ' ').trim();
      if (t && rx.test(t) && t.length < 400 && !seen.has(t)) { seen.add(t); out.push(t); }
    };
    for (const el of document.querySelectorAll('body *')) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      for (const n of el.childNodes) if (n.nodeType === 3) take(n.textContent);
      if (el.placeholder) take(`[placeholder] ${el.placeholder}`);
      if (el.title) take(`[title] ${el.title}`);
      if (el.tagName === 'OPTION') take(`[option] ${el.text}`);
    }
    return out;
  }, RX.source);

async function nav(p, label) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('.agri-nav', { hasText: label }).first().click();
  await p.waitForTimeout(900);
}
async function clickText(p, rx) {
  const b = p.locator('button:visible, div[role=button]:visible, span:visible').filter({ hasText: rx }).first();
  if (!(await b.count())) return false;
  await b.click();
  await p.waitForTimeout(700);
  return true;
}

const MODES = [
  ['base', undefined],
  ['parsel-blok', (u) => { u.terminology = { l2: 'Parsel', l3: 'Blok' }; }],
];
// One fresh page per screen (the prototype must never be resized or left with a modal open).
async function screen(tag, mutate, name, go) {
  const p = await openFin(browser, width, { noNav: true, mutate });
  await finFarm(p, 'Quba Bağı');
  const before = new Set(await lines(p));
  await go(p);
  console.log(`== ${tag} ${name}`);
  for (const l of await lines(p)) if (!name.includes('wizard') || !before.has(l)) console.log(l);
  await p.context().close();
}
for (const [tag, mutate] of MODES) {
  await screen(tag, mutate, 'land list', (p) => nav(p, 'Bağlar & Torpaq'));
  await screen(tag, mutate, 'create wizard step 1', async (p) => {
    await nav(p, 'Bağlar & Torpaq');
    if (!(await clickText(p, /(Kvartal|Parsel) əlavə et/))) console.log('create button not found');
  });
  await screen(tag, mutate, 'plantings', (p) => nav(p, 'Əkmələr'));
  await screen(tag, mutate, 'field work', (p) => nav(p, 'Sahə işləri'));
}
await browser.close();
