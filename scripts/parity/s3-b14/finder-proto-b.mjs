// S3 B14b sort finder, prototype: the panel on the kvartal detail, hit clicks (same / other / archived / another
// orchard), «Bütün bağlar», roles, keyboard. Throwaway contexts, read-only besides local UI state.
// Usage: SHOOMLA_OWNER_DATA=<file> node finder-proto-b.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  await protoNav(p, width, 'Bağlar & Torpaq');
  return p;
}
const farm = async (p, name) => {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
};
const top = async (p, n = 26) => (await p.evaluate(() => document.querySelector('main').innerText)).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n).join(' / ');
const chip = (p, name) => p.locator('main button').filter({ hasText: new RegExp(`^${name}$`) }).first();
const openFinder = (p) => p.locator('main button').filter({ hasText: /^Filtr/ }).first().click();
const hit = (p, text, nth = 0) => p.locator('main').getByText(text, { exact: true }).nth(nth);
// The panel box with its neighbours, and every hit with its cursor.
const panel = (p) => p.evaluate(() => {
  const sty = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} mb ${c.marginBottom} mt ${c.marginTop} cur ${c.cursor}`; };
  const txt = (e) => (e ? `«${(e.innerText || '').trim().replace(/\n+/g, ' | ').slice(0, 70)}» ${sty(e)}` : 'none');
  const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
  if (!t) return null;
  const box = t.parentElement.parentElement;
  const hb = box.children[2];
  return { box: sty(box), prev: txt(box.previousElementSibling), next: txt(box.nextElementSibling),
    hits: hb ? [...hb.children].map((h) => txt(h) + ' tab ' + h.tabIndex) : [] };
});
const scrollW = (p) => p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth} scrollY ${Math.round(scrollY)}`);

try {
  // 1. Sahib, Quba: hit → detail, panel above the breadcrumb; another hit from the detail; orchard switch on the detail.
  let p = await protoAs('');
  await farm(p, 'Quba Bağı').catch(() => {});
  await openFinder(p); await p.waitForTimeout(400);
  await chip(p, 'Fuji').click(); await p.waitForTimeout(400);
  show('1a list panel', await panel(p));
  await hit(p, 'Alma bağı · 1-ci kvartal').hover(); await p.waitForTimeout(200);
  show('1a hit hover', await hit(p, 'Alma bağı · 1-ci kvartal').evaluate((e) => { const c = getComputedStyle(e.parentElement); return `${c.backgroundColor} ${c.filter} ${c.textDecorationLine} cur ${c.cursor}`; }));
  await hit(p, 'Alma bağı · 1-ci kvartal').click(); await p.waitForTimeout(900);
  show('1b detail top', await top(p));
  show('1b detail panel', await panel(p));
  show('1b scroll', await scrollW(p));
  await hit(p, 'Alma bağı · 3-cü kvartal').click(); await p.waitForTimeout(900);
  show('1c other hit from the detail top', await top(p, 40));
  await chip(p, 'Fuji').click(); await p.waitForTimeout(400);
  show('1d unpicked on the detail', await top(p, 22));
  show('1d panel', await panel(p));
  await openFinder(p); await p.waitForTimeout(400);
  show('1e «Filtr» on the detail closes panel?', (await panel(p)) === null);
  show('1e top', await top(p, 12));
  await openFinder(p); await p.waitForTimeout(400);
  await chip(p, 'Fuji').click(); await p.waitForTimeout(300);
  await p.locator('main button').filter({ hasText: /^Təmizlə ×$/ }).click(); await p.waitForTimeout(400);
  show('1f «Təmizlə ×» on the detail top', await top(p, 12));
  await openFinder(p); await p.waitForTimeout(300);
  await chip(p, 'Fuji').click(); await p.waitForTimeout(300);
  await farm(p, 'Şamaxı Bağı');
  show('1g orchard switch on the detail top', await top(p, 22));
  show('1g panel', await panel(p));
  await farm(p, 'Quba Bağı');
  show('1h back to Quba top', await top(p, 22));
  // Another module and back while on a detail.
  await hit(p, 'Alma bağı · 1-ci kvartal').click().catch(() => {}); await p.waitForTimeout(800);
  await protoNav(p, width, 'Əkmələr & Mövsümlər');
  await protoNav(p, width, 'Bağlar & Torpaq');
  show('1i module and back from the detail top', await top(p, 22));
  show('1i panel', await panel(p));
  await p.context().close();

  // 2. QA-SEZON: archived hit from the list and from a detail.
  p = await protoAs('');
  await farm(p, 'QA-SEZON');
  await openFinder(p); await p.waitForTimeout(400);
  await chip(p, 'Golden').click(); await p.waitForTimeout(400);
  show('2a QA-SEZON Golden panel', await panel(p));
  await hit(p, 'Alma bağı · 1-ci kvartal').click(); await p.waitForTimeout(900);
  show('2b detail top', await top(p, 30));
  await chip(p, 'QA-S Şpanka').click(); await p.waitForTimeout(400);
  show('2c Şpanka on the detail panel', await panel(p));
  await hit(p, 'Albalı bağı · 1-ci kvartal').click(); await p.waitForTimeout(900);
  show('2d archived hit from the detail top', await top(p, 40));
  await p.context().close();

  // 3. «Bütün bağlar»: panel place on the list, a hit of each orchard, the detail.
  p = await protoAs('');
  await farm(p, 'Bütün bağlar');
  await openFinder(p); await p.waitForTimeout(400);
  await chip(p, 'Fuji').click(); await p.waitForTimeout(400);
  show('3a all list top', await top(p, 12));
  show('3a all panel', await panel(p));
  await hit(p, 'Alma bağı · 1-ci kvartal', 1).click(); await p.waitForTimeout(900);
  show('3b second «1-ci kvartal» hit top', await top(p, 44));
  show('3b panel', await panel(p));
  show('3b header farm', await p.locator('header button').nth(1).innerText());
  await p.context().close();

  // 4. Roles: view (qa-baxis), aqronom: hit click, order of the banner and the panel on the detail.
  for (const email of ['qa-baxis@qa.az', 'qa-aqronom@qa.az']) {
    p = await protoAs(email);
    await openFinder(p); await p.waitForTimeout(400);
    show(`4 ${email} chips top`, await top(p, 30));
    const first = p.locator('main button').filter({ hasText: /^Golden$/ }).first();
    await first.click(); await p.waitForTimeout(400);
    show(`4 ${email} panel`, await panel(p));
    const h = await p.evaluate(() => { const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı'); const hb = t?.parentElement.parentElement.children[2]; return hb?.children[0]?.children[0]?.innerText.trim() ?? null; });
    if (h) { await hit(p, h).click(); await p.waitForTimeout(900); }
    show(`4 ${email} after hit click top`, await top(p, 40));
    show(`4 ${email} panel on the detail`, await panel(p));
    await p.context().close();
  }

  // 5. Keyboard: Tab from the last chip, with hits listed.
  p = await protoAs('');
  await farm(p, 'Quba Bağı').catch(() => {});
  await openFinder(p); await p.waitForTimeout(400);
  await chip(p, 'Fuji').click(); await p.waitForTimeout(300);
  await chip(p, 'Elegant Lady').focus();
  await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  show('5 Tab after the last chip focuses', await p.evaluate(() => `${document.activeElement?.tagName} «${document.activeElement?.innerText?.trim().replace(/\n+/g, ' | ').slice(0, 50)}»`));
  await p.locator('main button').filter({ hasText: /^Filtr/ }).first().focus();
  await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  show('5 Enter on «Filtr» closes panel?', (await panel(p)) === null);
  await p.keyboard.press('Space'); await p.waitForTimeout(300);
  show('5 Space on «Filtr» opens panel?', (await panel(p)) !== null);
  await p.context().close();
} finally {
  await browser.close();
}
