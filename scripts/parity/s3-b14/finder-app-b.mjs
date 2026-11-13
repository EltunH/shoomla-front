// S3 B14b: the app's sort finder as finder-proto-b.mjs measures the prototype: the panel on the kvartal detail, hit
// clicks (same / other / archived / another orchard), «Bütün bağlar», roles, keyboard. The archive step writes only
// to the in-page mock (gone on reload). Write the output outside the repo while it runs, copy it to out/ after.
// Usage: node finder-app-b.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

const top = async (p, n = 26) => (await p.evaluate(() => document.querySelector('main').innerText)).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n).join(' / ');
const panel = (p) => p.evaluate(() => {
  const sty = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} mb ${c.marginBottom} mt ${c.marginTop} cur ${c.cursor}`; };
  const txt = (e) => (e ? `«${(e.innerText || '').trim().replace(/\n+/g, ' | ').slice(0, 70)}» ${sty(e)}` : 'none');
  const s = document.querySelector('#land-sort-finder');
  if (!s) return null;
  const boxes = [...s.querySelectorAll('ul > li > *')];
  const none = [...s.querySelectorAll('p')].map((e) => txt(e));
  return { box: sty(s), prev: txt(s.previousElementSibling), next: txt(s.nextElementSibling),
    hits: boxes.map((h) => { const c = getComputedStyle(h); return `${h.tagName} ${txt(h)} tab ${h.tabIndex} href ${h.getAttribute('href')} bg ${c.backgroundColor} bd ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} deco ${c.textDecorationLine} :: ${[...h.children].map((k) => { const r = k.getBoundingClientRect(); const kc = getComputedStyle(k); return `${Math.round(r.width)}x${Math.round(r.height)} ${kc.fontSize}/${kc.fontWeight} ${kc.color}`; }).join(' ;; ')}`; }),
    none };
});
const filtr = (p) => p.evaluate(() => { const b = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Filtr/.test(e.innerText.trim())); if (!b) return 'none'; const r = b.getBoundingClientRect(); const c = getComputedStyle(b);
  return `«${b.innerText.trim()}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} col ${c.color} bd ${c.borderTopColor} pad ${c.padding} disabled=${b.disabled} expanded=${b.getAttribute('aria-expanded')} title=${b.closest('[title]')?.title ?? ''}`; });
const scrollW = (p) => p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth} scrollY ${Math.round(scrollY)}`);
const clickFiltr = (p) => p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().click();
const chip = (p, name) => p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: new RegExp(`^${name}$`) });
const hit = (p, text, nth = 0) => p.locator('#land-sort-finder ul > li > *').filter({ hasText: text }).nth(nth);
const settle = (p, ms = 700) => p.waitForTimeout(ms);
const path = (p) => new URL(p.url()).pathname;
const farm = async (p, name) => {
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) {
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(600);
  }
  await item.click();
  await p.waitForTimeout(1500);
};

try {
  // 1. Sahib, Quba.
  let p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  await settle(p, 1500);
  show('0 detail filtr closed', await filtr(p));
  show('0 detail panel', await panel(p));
  await p.goto('http://localhost:5173/orchards'); await settle(p, 1500);
  await clickFiltr(p); await settle(p);
  await chip(p, 'Fuji').click(); await settle(p);
  show('1a list panel', await panel(p));
  await hit(p, 'Alma bağı · 1-ci kvartal').hover(); await p.waitForTimeout(200);
  show('1a hit hover', await hit(p, 'Alma bağı · 1-ci kvartal').evaluate((e) => { const c = getComputedStyle(e); return `${c.backgroundColor} ${c.filter} ${c.textDecorationLine} cur ${c.cursor}`; }));
  await hit(p, 'Alma bağı · 1-ci kvartal').click(); await settle(p, 1200);
  show('1b path', path(p));
  show('1b detail top', await top(p));
  show('1b detail panel', await panel(p));
  show('1b filtr', await filtr(p));
  show('1b scroll', await scrollW(p));
  await hit(p, 'Alma bağı · 1-ci kvartal').click(); await settle(p, 900);
  show('1b2 same hit again path', path(p));
  await hit(p, 'Alma bağı · 3-cü kvartal').dblclick(); await settle(p, 1200);
  show('1c other hit (double click) path', path(p));
  show('1c top', await top(p, 40));
  await chip(p, 'Fuji').click(); await settle(p);
  show('1d unpicked on the detail', await top(p, 22));
  show('1d panel', await panel(p));
  await clickFiltr(p); await settle(p);
  show('1e «Filtr» on the detail closes panel?', (await panel(p)) === null);
  show('1e top', await top(p, 12));
  await clickFiltr(p); await settle(p);
  await chip(p, 'Fuji').click(); await settle(p, 300);
  await p.locator('#land-sort-finder button').filter({ hasText: 'Təmizlə' }).click(); await settle(p);
  show('1f «Təmizlə ×» on the detail top', await top(p, 12));
  show('1f path', path(p));
  await clickFiltr(p); await settle(p, 300);
  await chip(p, 'Fuji').click(); await settle(p, 300);
  await farm(p, 'Şamaxı');
  show('1g orchard switch on the detail top', await top(p, 22));
  show('1g panel', await panel(p));
  await farm(p, 'Quba');
  show('1h back to Quba top', await top(p, 30));
  show('1h panel', await panel(p));
  // Breadcrumb back to the list.
  await p.locator('main nav a').first().click(); await settle(p, 1000);
  show('1j breadcrumb orchard: path', path(p));
  show('1j panel', (await panel(p))?.box);
  show('1j filtr', await filtr(p));
  // 2. Archived hit: archive «Şaftalı bağı · 1-ci kvartal» (f1k4) through the app, then use its hit.
  const q = await openApp(browser, '/orchards/f1k4', width, 900, 'sahib@shoomla.az');
  await settle(q, 1500);
  await q.getByRole('button', { name: 'Sil' }).click(); await settle(q, 500);
  await q.getByRole('button', { name: 'Arxivə göndər' }).click(); await settle(q, 1500);
  show('2 after archive path', path(q));
  await clickFiltr(q); await settle(q);
  show('2 chips after archive', await q.evaluate(() => [...document.querySelectorAll('#land-sort-finder button[aria-pressed]')].map((b) => b.innerText.trim())));
  await chip(q, 'Cresthaven').click(); await settle(q);
  show('2a archived hit panel', await panel(q));
  await hit(q, 'Şaftalı bağı · 1-ci kvartal').click(); await settle(q, 1000);
  show('2a archived hit clicked on the list: path', path(q));
  show('2a top', await top(q, 14));
  await chip(q, 'Fuji').click(); await settle(q);
  await hit(q, 'Alma bağı · 1-ci kvartal').click(); await settle(q, 1200);
  await chip(q, 'Cresthaven').click(); await settle(q);
  show('2c on the detail panel', await panel(q));
  await hit(q, 'Şaftalı bağı · 1-ci kvartal').click(); await settle(q, 1200);
  show('2d archived hit from the detail: path', path(q));
  show('2d top', await top(q, 30));
  await q.context().close();

  // 3. «Bütün bağlar».
  await farm(p, 'Bütün bağlar');
  show('3a all filtr', await filtr(p));
  show('3a all chips', await p.evaluate(() => [...document.querySelectorAll('#land-sort-finder button[aria-pressed]')].map((b) => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : ''))));
  await chip(p, 'Golden').click(); await settle(p);
  show('3a all list top', await top(p, 14));
  show('3a all panel', await panel(p));
  show('3a scroll', await scrollW(p));
  await hit(p, 'Şamaxı Bağı').click(); await settle(p, 1500);
  show('3b path', path(p));
  show('3b top', await top(p, 44));
  show('3b panel', await panel(p));
  show('3b header farm', await p.locator('header button[aria-label*=":"]').first().innerText());
  show('3b scroll', await scrollW(p));
  await p.context().close();

  // 4. Roles.
  for (const email of ['baxis@shoomla.az', 'aqronom@shoomla.az']) {
    p = await openApp(browser, '/orchards', width, 900, email);
    await settle(p, 1500);
    await clickFiltr(p); await settle(p);
    await chip(p, 'Golden').click(); await settle(p);
    show(`4 ${email} panel`, await panel(p));
    await hit(p, 'Alma bağı · 1-ci kvartal').click(); await settle(p, 1200);
    show(`4 ${email} after hit click path`, path(p));
    show(`4 ${email} top`, await top(p, 34));
    show(`4 ${email} panel after`, await panel(p));
    show(`4 ${email} toasts`, await p.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert]')].map((e) => e.innerText.trim()).filter(Boolean)));
    await p.context().close();
  }

  // 5. Keyboard.
  p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await settle(p, 1500);
  await clickFiltr(p); await settle(p);
  await chip(p, 'Fuji').click(); await settle(p);
  await chip(p, 'Redhaven').focus();
  await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  show('5 Tab after the last chip focuses', await p.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return `${e.tagName} «${e.innerText?.trim().replace(/\n+/g, ' | ').slice(0, 50)}» outline ${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} shadow ${c.boxShadow}`; }));
  await p.keyboard.press('Enter'); await settle(p, 1200);
  show('5 Enter on the hit: path', path(p));
  show('5 focus after Enter', await p.evaluate(() => { const e = document.activeElement; return e.tagName + ' «' + (e.innerText ?? '').trim().split(String.fromCharCode(10)).join(' | ').slice(0, 50) + '» scrollY ' + Math.round(scrollY); }));
  await p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().focus();
  await p.keyboard.press('Enter'); await settle(p, 300);
  show('5 Enter on «Filtr» closes panel?', (await panel(p)) === null);
  await p.keyboard.press('Space'); await settle(p, 300);
  show('5 Space on «Filtr» opens panel?', (await panel(p)) !== null);
  // Another module and back through the navigation.
  if (width < 820) { await p.locator('header button:visible').first().click(); await p.waitForTimeout(500); }
  await p.getByRole('link', { name: /Əkmələr/ }).first().click(); await settle(p, 1200);
  if (width < 820) { await p.locator('header button:visible').first().click(); await p.waitForTimeout(500); }
  await p.getByRole('link', { name: /Bağlar & Torpaq/ }).first().click(); await settle(p, 1200);
  show('6 module and back: path', path(p));
  show('6 filtr', await filtr(p));
  show('6 panel', (await panel(p))?.box);
  await p.context().close();
} finally {
  await browser.close();
}
