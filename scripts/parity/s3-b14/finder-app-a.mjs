// S3 B14a: the app's sort finder on the land list of one orchard, measured as finder-proto.mjs measures the prototype
// (steps A-K, S and the empty orchard). Read-only. Write the output outside the repo while it runs (the dev server
// reloads on a repo write), copy it to out/ after.
// Usage: node finder-app-a.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

const box = `(e) => { if (!e) return 'none'; const r = e.getBoundingClientRect(); const c = getComputedStyle(e);
  return '«' + (e.innerText ?? '').trim().replace(/\\n+/g, ' | ').slice(0, 70) + '» ' + Math.round(r.x) + ',' + Math.round(r.y) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)
    + ' bg ' + c.backgroundColor + ' col ' + c.color + ' bd ' + c.borderTopWidth + ' ' + c.borderTopColor + ' r ' + c.borderTopLeftRadius
    + ' pad ' + c.padding + ' font ' + c.fontSize + '/' + c.fontWeight + ' gap ' + c.gap + ' mb ' + c.marginBottom + ' mt ' + c.marginTop + ' cur ' + c.cursor + ' flex ' + c.flex; }`;
const filtr = (p) => p.evaluate(`(() => { const box = ${box}; const b = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Filtr/.test(e.innerText.trim()));
  const i = b?.querySelector('svg')?.getBoundingClientRect();
  return box(b) + ' disabled=' + b?.disabled + ' expanded=' + b?.getAttribute('aria-expanded') + ' icon ' + Math.round(i?.width) + 'x' + Math.round(i?.height) + ' title=' + (b?.closest('[title]')?.title ?? ''); })()`);
const panel = (p) => p.evaluate(`(() => { const box = ${box}; const s = document.querySelector('#land-sort-finder'); if (!s) return null;
  const head = s.firstElementChild; const chips = [...s.querySelectorAll('button[aria-pressed]')]; const list = s.querySelector('ul');
  const dot = (b) => { const d = b.firstElementChild; const c = getComputedStyle(d); const r = d.getBoundingClientRect(); return ' dot ' + r.width + 'x' + r.height + ' ' + c.backgroundColor + ' r ' + c.borderTopLeftRadius; };
  return { box: box(s).replace(/«.*» /, ''), head: box(head).replace(/«.*» /, ''), headKids: [...head.children].map((k) => k.tagName.toLowerCase() + ' ' + box(k)),
    chipsRow: chips[0] ? box(chips[0].parentElement).replace(/«.*» /, '') : 'none',
    chips: chips.map((b) => box(b) + dot(b) + ' pressed=' + b.getAttribute('aria-pressed')),
    hitsBox: list ? box(list.parentElement).replace(/«.*» /, '') : (s.children[2] ? box(s.children[2]) : 'none'),
    hits: list ? [...list.children].map((li) => box(li) + ' :: ' + [...li.children].map((k) => box(k) + ' fvn ' + getComputedStyle(k).fontVariantNumeric).join(' ;; ')) : [],
    prev: s.previousElementSibling?.innerText.trim().replace(/\\n+/g, ' | ').slice(0, 60), next: s.nextElementSibling?.innerText.trim().replace(/\\n+/g, ' | ').slice(0, 60) }; })()`);
const ledger = (p) => p.evaluate(() => [...document.querySelectorAll('main [role="row"], main li')].filter((e) => e.offsetParent && /kvartal|parsel/.test(e.innerText)).slice(0, 6).map((e) => { const c = getComputedStyle(e); return `${e.innerText.trim().split('\n')[0]} op ${c.opacity} sh ${c.boxShadow}`; }));
const scrollW = (p) => p.evaluate(() => `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
const clickFiltr = (p) => p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().click();
const chip = (p, name) => p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: new RegExp(`^${name}$`) });
const settle = (p) => p.waitForTimeout(500);
const farm = async (p, name) => {
  // The orchard switcher of the top bar.
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) {
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(600);
  }
  await item.click();
  await p.waitForTimeout(1500);
};

try {
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  show('A filtr closed', await filtr(p));
  show('A panel', await panel(p));
  show('A ledger', await ledger(p));
  await clickFiltr(p); await settle(p);
  show('B filtr open', await filtr(p));
  show('B panel', await panel(p));
  show('B scroll', await scrollW(p));
  await chip(p, 'Fuji').click(); await settle(p);
  show('C filtr Fuji', await filtr(p));
  show('C panel', await panel(p));
  show('C ledger', await ledger(p));
  show('C scroll', await scrollW(p));
  await chip(p, 'Fuji').hover(); show('C chip hover filter', await chip(p, 'Fuji').evaluate((e) => getComputedStyle(e).filter));
  await chip(p, 'Fuji').click(); await settle(p);
  show('D same chip again filtr', await filtr(p));
  show('D hits', (await panel(p)).hits);
  await chip(p, 'Gala').dblclick(); await settle(p);
  show('E dblclick Gala filtr', await filtr(p));
  await chip(p, 'Gala').click(); await settle(p);
  show('F Gala', await filtr(p));
  show('F Gala hits', (await panel(p)).hits);
  await p.keyboard.press('Escape'); await settle(p);
  show('G after Escape panel?', (await panel(p)) !== null);
  await p.locator('main h1').click(); await settle(p);
  show('H after outside click panel?', (await panel(p)) !== null);
  await clickFiltr(p); await settle(p);
  show('I header toggle closes, panel?', (await panel(p)) !== null);
  show('I filtr (sort kept?)', await filtr(p));
  show('I ledger', await ledger(p));
  await clickFiltr(p); await settle(p);
  show('J reopen chips', (await panel(p)).chips.map((c) => c.replace(/» .* pressed=/, '» pressed=')));
  await p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().dblclick(); await settle(p);
  show('K dblclick header, panel?', (await panel(p)) !== null);
  await chip(p, 'Rozblov').click(); await settle(p);
  show('L Rozblov hits', (await panel(p)).hits.map((h) => h.split('»')[0]));
  await chip(p, 'Golden').click(); await settle(p);
  show('L Golden panel', await panel(p));
  await chip(p, 'Fuji').click(); await settle(p);
  await farm(p, 'Şamaxı');
  show('S Şamaxı filtr', await filtr(p));
  show('S Şamaxı panel', await panel(p));
  await chip(p, 'Golden').click(); await settle(p);
  show('S Şamaxı Golden hits', (await panel(p)).hits.map((h) => h.split('»')[0]));
  await p.locator('#land-sort-finder button').filter({ hasText: 'Təmizlə' }).hover();
  show('T clear hover', await p.locator('#land-sort-finder button').filter({ hasText: 'Təmizlə' }).evaluate((e) => getComputedStyle(e).filter + ' cur ' + getComputedStyle(e).cursor));
  await p.locator('#land-sort-finder button').filter({ hasText: 'Təmizlə' }).click(); await settle(p);
  show('T after clear panel?', (await panel(p)) !== null);
  show('T filtr', await filtr(p));
  await farm(p, 'Bütün bağlar');
  show('U all filtr', await filtr(p));
  await p.close();

  const e = await openApp(browser, '/orchards', width, 900, 'yeni@shoomla.az');
  await e.waitForTimeout(1500);
  show('Y empty filtr', await filtr(e));
  await clickFiltr(e); await settle(e);
  show('Y empty panel', await panel(e));
  show('Y scroll', await scrollW(e));
} finally {
  await browser.close();
}
