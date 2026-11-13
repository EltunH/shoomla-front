// Gate S3 B14a round 1: the same steps on the prototype and on the app (land list of one orchard, sort finder).
// Read-only. Write the output outside the repo while it runs.
// Usage: SHOOMLA_OWNER_DATA=<file> node gate-measure.mjs proto|app [width]
import { chromium, openProto, openApp, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const isProto = side === 'proto';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

// Page-side helpers, injected once per page as window.__g.
const HELPERS = `window.__g = (() => {
  const sty = (e) => { if (!e) return 'none'; const r = e.getBoundingClientRect(); const c = getComputedStyle(e);
    return Math.round(r.x) + ',' + Math.round(r.y) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' bg ' + c.backgroundColor + ' col ' + c.color
      + ' bd ' + c.borderTopWidth + ' ' + c.borderTopColor + ' r ' + c.borderTopLeftRadius + ' pad ' + c.padding + ' font ' + c.fontSize + '/' + c.fontWeight
      + ' lh ' + c.lineHeight + ' gap ' + c.gap + ' mb ' + c.marginBottom + ' mt ' + c.marginTop + ' pt ' + c.paddingTop + ' btc ' + c.borderTopColor + ' cur ' + c.cursor
      + ' filt ' + c.filter + ' op ' + c.opacity + ' fvn ' + c.fontVariantNumeric + ' wrap ' + c.flexWrap + ' flex ' + c.flex + ' ws ' + c.whiteSpace; };
  const txt = (e) => (e?.innerText ?? '').trim().replace(/\\n+/g, ' | ');
  const filtr = () => [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Filtr/.test(e.innerText.trim()));
  const panelEl = () => { const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı'); return t ? t.parentElement.parentElement : null; };
  const hitEls = (root) => [...root.querySelectorAll('*')].filter((e) => e.children.length === 2 && e.children[0].tagName === 'SPAN' && / bağı · /.test(e.children[0].innerText));
  const panel = () => { const box = panelEl(); if (!box) return null; const head = box.firstElementChild; const chipsRow = head.nextElementSibling;
    const chips = chipsRow ? [...chipsRow.querySelectorAll('button')] : [];
    const hitsBox = chipsRow ? chipsRow.nextElementSibling : null;
    const noHit = [...box.querySelectorAll('div, p')].find((e) => e.children.length === 0 && /tapılmadı/.test(e.innerText));
    return { box: sty(box), head: sty(head), headKids: [...head.children].map((k) => k.tagName.toLowerCase() + ' «' + txt(k) + '» ' + sty(k)),
      chipsRow: chipsRow ? sty(chipsRow) : 'none',
      chips: chips.map((b) => '«' + txt(b) + '» ' + sty(b) + ' dot ' + sty(b.firstElementChild).split(' bd ')[0]),
      hitsBox: hitsBox ? sty(hitsBox) : 'none',
      hits: hitEls(box).map((h) => '«' + txt(h) + '» ' + sty(h) + ' :: ' + [...h.children].map(sty).join(' ;; ')),
      noHit: noHit ? '«' + txt(noHit) + '» ' + sty(noHit) : 'none',
      prev: txt(box.previousElementSibling).slice(0, 60), next: txt(box.nextElementSibling).slice(0, 60) }; };
  const outside = () => { const p = panelEl(); return [...document.querySelectorAll('main *')].filter((e) => e.offsetParent && !(p && p.contains(e)) && (getComputedStyle(e).opacity !== '1' || /inset/.test(getComputedStyle(e).boxShadow))).length; };
  return { sty, txt, filtr: () => '«' + txt(filtr()) + '» ' + sty(filtr()) + ' disabled=' + filtr()?.disabled, panel, outside,
    scroll: () => document.documentElement.scrollWidth + ' / ' + innerWidth, active: () => txt(document.activeElement) + ' ' + document.activeElement?.tagName };
})()`;
const g = async (p, expr) => { await p.evaluate(HELPERS); return p.evaluate(expr); };
const pause = (p, ms = 500) => p.waitForTimeout(ms);
const filtrLoc = (p) => p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first();
const chipLoc = (p, name) => (isProto
  ? p.locator('main button').filter({ hasText: new RegExp(`^${name}$`) }).first()
  : p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: new RegExp(`^${name}$`) }).first());
const clearLoc = (p) => p.locator('main button').filter({ hasText: /^Təmizlə/ }).first();
const farm = async (p, name) => {
  if (isProto) {
    await p.locator('header button').nth(1).click(); await pause(p, 400);
    await p.locator('header .agri-row').getByText(name, { exact: true }).first().click(); await pause(p, 900);
    return;
  }
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) { await p.locator('header button[aria-label*=":"]').first().click(); await pause(p, 600); }
  await item.click(); await pause(p, 1500);
};

try {
  let p;
  if (isProto) { p = await openProto(browser, width); await protoNav(p, width, 'Bağlar & Torpaq'); await farm(p, 'Quba Bağı'); }
  else { p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az'); await pause(p, 1500); }

  show('A filtr closed', await g(p, '__g.filtr()'));
  show('A outside ring/op count', await g(p, '__g.outside()'));
  await filtrLoc(p).hover(); await pause(p, 200);
  show('A filtr hover', await g(p, '__g.filtr()'));
  await filtrLoc(p).click(); await pause(p);
  show('B filtr open', await g(p, '__g.filtr()'));
  show('B panel', await g(p, '__g.panel()'));
  show('B scroll', await g(p, '__g.scroll()'));
  const first = (await g(p, '__g.panel()')).chips.map((c) => c.match(/^«(.*?)»/)[1]);
  await chipLoc(p, first[0]).hover(); await pause(p, 200);
  show('B chip hover', (await g(p, '__g.panel()')).chips[0]);
  await clearLoc(p).hover(); await pause(p, 200);
  show('B clear hover', (await g(p, '__g.panel()')).headKids.at(-1));
  await chipLoc(p, 'Fuji').click(); await pause(p);
  show('C filtr Fuji', await g(p, '__g.filtr()'));
  show('C panel', await g(p, '__g.panel()'));
  show('C outside ring/op count', await g(p, '__g.outside()'));
  show('C scroll', await g(p, '__g.scroll()'));
  await filtrLoc(p).hover(); await pause(p, 200);
  show('C filtr hover picked', await g(p, '__g.filtr()'));
  const hit0 = p.locator('main span').filter({ hasText: / bağı · / }).first();
  await hit0.hover(); await pause(p, 200);
  show('C hit hover', (await g(p, '__g.panel()')).hits[0]);
  await chipLoc(p, 'Fuji').click(); await pause(p);
  show('D same chip again filtr', await g(p, '__g.filtr()'));
  show('D hitsBox', (await g(p, '__g.panel()')).hitsBox);
  await chipLoc(p, 'Gala').dblclick(); await pause(p);
  show('E dblclick Gala filtr', await g(p, '__g.filtr()'));
  await chipLoc(p, 'Gala').click(); await pause(p);
  await chipLoc(p, 'Gala').click(); await pause(p);
  await chipLoc(p, 'Gala').click(); await pause(p);
  show('E2 Gala x3 filtr', await g(p, '__g.filtr()'));
  show('E2 Gala hits', (await g(p, '__g.panel()')).hits);
  await chipLoc(p, 'Fuji').click(); await pause(p);
  show('F switch Gala->Fuji pressed chips', (await g(p, '__g.panel()')).chips.filter((c) => /bg rgb\(22, 163, 74\)/.test(c)).map((c) => c.split('»')[0]));
  await p.keyboard.press('Escape'); await pause(p);
  show('G after Escape panel?', (await g(p, '__g.panel()')) !== null);
  await p.locator('main h1, main').first().click({ position: { x: 5, y: 5 } }); await pause(p);
  show('H after outside click panel?', (await g(p, '__g.panel()')) !== null);
  await filtrLoc(p).click(); await pause(p);
  show('I header closes, panel?', (await g(p, '__g.panel()')) !== null);
  show('I filtr', await g(p, '__g.filtr()'));
  show('I outside ring/op count', await g(p, '__g.outside()'));
  await filtrLoc(p).click(); await pause(p);
  show('J reopen pressed', (await g(p, '__g.panel()')).chips.filter((c) => /bg rgb\(22, 163, 74\)/.test(c)).map((c) => c.split('»')[0]));
  await filtrLoc(p).dblclick(); await pause(p);
  show('K dblclick header panel?', (await g(p, '__g.panel()')) !== null);
  await chipLoc(p, 'Rozblov').click(); await pause(p);
  show('L Rozblov hits', (await g(p, '__g.panel()')).hits);
  // keyboard on chips
  await chipLoc(p, 'Rozblov').focus(); await p.keyboard.press('Enter'); await pause(p);
  show('M Enter on Rozblov filtr', await g(p, '__g.filtr()'));
  await p.keyboard.press('Tab'); await pause(p, 200);
  show('M Tab focus', await g(p, '__g.active()'));
  await p.keyboard.press('Space'); await pause(p);
  show('M Space filtr', await g(p, '__g.filtr()'));
  await clearLoc(p).click(); await pause(p);
  show('N after clear panel?', (await g(p, '__g.panel()')) !== null);
  show('N filtr', await g(p, '__g.filtr()'));
  await clearLoc(p).count().then((n) => show('N clear count', n));
  // pick Fuji, switch orchard
  await filtrLoc(p).click(); await pause(p);
  await chipLoc(p, 'Fuji').click(); await pause(p);
  await farm(p, 'Şamaxı Bağı');
  show('S Şamaxı filtr', await g(p, '__g.filtr()'));
  show('S Şamaxı panel', await g(p, '__g.panel()'));
  show('S scroll', await g(p, '__g.scroll()'));
  const sChips = (await g(p, '__g.panel()')).chips.map((c) => c.match(/^«(.*?)»/)[1]);
  for (const name of sChips) {
    await chipLoc(p, name).click(); await pause(p);
    show(`S Şamaxı ${name} hits`, (await g(p, '__g.panel()')).hits.map((h) => h.split('» ')[0] + '»'));
  }
  if (isProto) {
    await farm(p, 'Test');
    show('T Test filtr', await g(p, '__g.filtr()'));
    show('T Test panel (picked)', await g(p, '__g.panel()'));
    await clearLoc(p).click(); await pause(p);
    await filtrLoc(p).click(); await pause(p);
    show('T Test panel (none)', await g(p, '__g.panel()'));
  }
} finally {
  await browser.close();
}
