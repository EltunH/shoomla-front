// Gate S3 B14b round 1, prototype edge set of the sort finder hit links: scroll position after a hit click, Escape /
// outside click on the detail, «Bütün bağlar» hit order (which orchard each hit opens), orchard switch from an
// «Bütün bağlar» detail, breadcrumb back under «Bütün bağlar», double click, hover on «Təmizlə ×». Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node gate-proto.mjs [width]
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
const chip = (p, name) => p.locator('main button').filter({ hasText: new RegExp(`^${name}$`) }).first();
const openFinder = (p) => p.locator('main button').filter({ hasText: /^Filtr/ }).first().click();
const panelOpen = (p) => p.evaluate(() => [...document.querySelectorAll('main span')].some((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı'));
const hitEls = (p) => p.evaluate(() => {
  const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
  const hb = t?.parentElement.parentElement.children[2];
  return hb ? [...hb.children].filter((h) => h.children.length === 2).map((h) => h.innerText.trim().replace(/\n+/g, ' | ')) : [];
});
const clickHit = (p, i) => p.evaluate((i) => {
  const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
  const hb = t.parentElement.parentElement.children[2];
  [...hb.children].filter((h) => h.children.length === 2)[i].click();
}, i);
const crumb = (p) => p.evaluate(() => {
  const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === '›');
  if (!t) return 'no crumb (list)';
  const row = t.parentElement;
  const r = row.getBoundingClientRect();
  return `«${row.innerText.trim().replace(/\n+/g, ' ')}» y ${Math.round(r.y)}`;
});
const scrollInfo = (p) => p.evaluate(() => {
  const m = document.querySelector('main');
  let sc = m; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  return `window ${Math.round(scrollY)} container ${sc && sc !== document.body ? `${sc.tagName}.${sc.className.toString().slice(0, 20)} top ${Math.round(sc.scrollTop)}` : 'none'}`;
});
const scrollBy = (p, y) => p.evaluate((y) => {
  const m = document.querySelector('main');
  let sc = m; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  if (sc && sc !== document.body) sc.scrollTop = y; else window.scrollTo(0, y);
}, y);

try {
  // P1. Scroll position after a hit click (Quba, «Fuji»).
  let p = await protoAs('');
  await farm(p, 'Quba Bağı').catch(() => {});
  await openFinder(p); await p.waitForTimeout(400);
  await chip(p, 'Fuji').click(); await p.waitForTimeout(400);
  await scrollBy(p, 120); await p.waitForTimeout(300);
  show('P1 before hit click', await scrollInfo(p));
  await clickHit(p, 0); await p.waitForTimeout(900);
  show('P1 after hit click', await scrollInfo(p));
  show('P1 crumb', await crumb(p));
  // P2. Escape and an outside click on the detail with the panel open.
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('P2 Escape: panel open', await panelOpen(p));
  await p.mouse.click(width - 20, 880); await p.waitForTimeout(300);
  show('P2 outside click: panel open', await panelOpen(p));
  // P6. Double click on a hit.
  await p.evaluate(() => {
    const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
    const h = [...t.parentElement.parentElement.children[2].children].filter((x) => x.children.length === 2)[2];
    h.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  });
  const third = (await hitEls(p))[2];
  await p.locator('main').getByText(third.split(' | ')[0], { exact: true }).dblclick(); await p.waitForTimeout(900);
  show('P6 double click on the third hit, crumb', await crumb(p));
  // P7. Hover on «Təmizlə ×».
  const clear = p.locator('main button').filter({ hasText: /^Təmizlə ×$/ });
  show('P7 «Təmizlə ×» rest', await clear.evaluate((e) => getComputedStyle(e).filter + ' ' + getComputedStyle(e).cursor));
  await clear.hover(); await p.waitForTimeout(200);
  show('P7 «Təmizlə ×» hover', await clear.evaluate((e) => getComputedStyle(e).filter));
  await p.context().close();

  // P3. «Bütün bağlar»: which orchard each hit opens, in list order.
  p = await protoAs('');
  await farm(p, 'Bütün bağlar');
  await openFinder(p); await p.waitForTimeout(400);
  show('P3 chips', await p.evaluate(() => {
    const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
    return [...t.parentElement.parentElement.children[1].children].map((b) => b.innerText.trim()).join(', ');
  }));
  for (const sort of ['Golden', 'Fuji', 'Gala', 'Redhaven']) {
    await chip(p, sort).click(); await p.waitForTimeout(400);
    const hs = await hitEls(p);
    const out = [];
    for (let i = 0; i < hs.length; i += 1) { await clickHit(p, i); await p.waitForTimeout(500); out.push(`${hs[i]} -> ${await crumb(p)}`); }
    show(`P3 ${sort} hits in order`, out);
    await chip(p, sort).click(); await p.waitForTimeout(300);
  }
  // P5. Breadcrumb orchard on an «Bütün bağlar» detail.
  await chip(p, 'Golden').click(); await p.waitForTimeout(300);
  await clickHit(p, 0); await p.waitForTimeout(600);
  show('P5 detail crumb', await crumb(p));
  await p.evaluate(() => { const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === '›'); t.previousElementSibling.click(); });
  await p.waitForTimeout(700);
  show('P5 after crumb orchard: crumb', await crumb(p));
  show('P5 panel open', await panelOpen(p));
  show('P5 header farm', await p.locator('header button').nth(1).innerText());
  // P4. Orchard switch from an «Bütün bağlar» detail of another orchard (QA-SEZON hit), then back.
  const hs = await hitEls(p);
  const last = hs.length - 1;
  await clickHit(p, last); await p.waitForTimeout(700);
  show('P4 detail of the last Golden hit', await crumb(p));
  await farm(p, 'Quba Bağı');
  show('P4 switch to Quba: crumb', await crumb(p));
  show('P4 switch to Quba: panel / hits', { open: await panelOpen(p), hits: await hitEls(p) });
  await farm(p, 'Bütün bağlar');
  show('P4 back to Bütün bağlar: crumb', await crumb(p));
  await farm(p, 'QA-SEZON');
  show('P4 switch to its own orchard: crumb', await crumb(p));
  await p.context().close();
} finally {
  await browser.close();
}
