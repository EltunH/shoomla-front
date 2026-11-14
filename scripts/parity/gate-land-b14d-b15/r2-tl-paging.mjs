// Gate land-b14d-b15 round 2 (copy of round 1 tl-paging.mjs with a width argument and extra app edges: close and
// reopen in the same kvartal, «Daha çox» then the active chip at once, a reset then «Daha çox» again, in-app links).
// Round 1 header:: «Tarixçə» paging edges on both sides, the rows shown after
// «Daha çox göstər» when (a) the active chip is clicked again, (b) another chip then back, (c) another kvartal then back.
// Prototype: owner data, Sahib, Quba «Alma bağı · 1-ci kvartal» (22 events). App: sahib@, f1k1 (16 events).
// Read only. Usage: SHOOMLA_OWNER_DATA=<file> node r2-tl-paging.mjs [proto|app|both] [width]
import { readFileSync } from 'node:fs';
import { chromium, protoNav, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const which = process.argv[2] ?? 'both';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

async function proto() {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  await protoNav(p, width, 'Bağlar & Torpaq');
  const openKv = async (name, farm) => {
    await p.locator('header input').first().fill(name);
    await p.waitForTimeout(500);
    await p.locator('header .agri-row').filter({ hasText: name }).filter({ hasText: farm + ' · kvartal' }).first().click();
    await p.waitForTimeout(1000);
  };
  const rows = () => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && d.firstElementChild && d.firstElementChild.tagName === 'SPAN' && getComputedStyle(d.firstElementChild).borderRadius === '50%' && getComputedStyle(d.firstElementChild).width === '9px').length);
  const more = () => p.evaluate(() => { const b = [...document.querySelectorAll('main button')].find((b) => b.offsetParent && /^Daha çox göstər/.test(b.innerText.trim())); return b ? b.innerText.trim() : null; });
  const chip = (name) => p.locator('main button').filter({ hasText: new RegExp(`^${name} · \\d+$`) }).first();
  const state = async (tag) => show(`P ${tag}`, { rows: await rows(), more: await more() });
  await openKv('Alma bağı · 1-ci kvartal', 'Quba Bağı');
  await p.locator('main span', { hasText: /^Tarixçə$/ }).last().click(); await p.waitForTimeout(500);
  await state('open');
  await p.locator('main button', { hasText: /^Daha çox göstər/ }).click(); await p.waitForTimeout(500);
  await state('after more');
  await chip('Hamısı').click(); await p.waitForTimeout(500);
  await state('(a) active chip «Hamısı» again');
  await p.locator('main button', { hasText: /^Daha çox göstər/ }).click(); await p.waitForTimeout(500);
  await state('more again');
  await chip('Sahə işləri').click(); await p.waitForTimeout(500);
  await state('chip Sahə işləri');
  await chip('Hamısı').click(); await p.waitForTimeout(500);
  await state('(b) back to Hamısı');
  await p.locator('main button', { hasText: /^Daha çox göstər/ }).click(); await p.waitForTimeout(500);
  await state('more once more');
  await p.locator('main span', { hasText: /^Tarixçə$/ }).last().click(); await p.waitForTimeout(500);
  await p.locator('main span', { hasText: /^Tarixçə$/ }).last().click(); await p.waitForTimeout(500);
  await state('(e) closed and reopened in the same kvartal');
  await openKv('Alma bağı · 4-cü kvartal', 'Quba Bağı');
  await state('other kvartal Alma 4-cü');
  await openKv('Alma bağı · 1-ci kvartal', 'Quba Bağı');
  await state('(c) back to Alma 1-ci');
  await context.close();
}

async function app() {
  const p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(4000);
  const go = async (path) => { await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path); await p.waitForTimeout(2500); };
  const rows = () => p.locator('[data-timeline] li').count();
  const more = async () => { const b = p.locator('[data-timeline] button', { hasText: 'Daha çox' }); return (await b.count()) ? (await b.innerText()).trim() : null; };
  const chip = (name) => p.locator('[data-timeline] button[aria-pressed]').filter({ hasText: name });
  const state = async (tag) => show(`A ${tag}`, { rows: await rows(), more: await more() });
  await p.locator('[data-timeline] button[aria-expanded]').click(); await p.waitForTimeout(800);
  await state('open');
  await p.locator('[data-timeline] button', { hasText: 'Daha çox' }).click(); await p.waitForTimeout(1200);
  await state('after more');
  await chip('Hamısı').click(); await p.waitForTimeout(1200);
  await state('(a) active chip «Hamısı» again');
  await chip('Sahə işləri').click(); await p.waitForTimeout(1500);
  await state('chip Sahə işləri');
  await chip('Hamısı').click(); await p.waitForTimeout(1500);
  await state('(b) back to Hamısı');
  await go('/orchards/f1k3');
  await state('other kvartal f1k3');
  await go('/orchards/f1k1');
  await state('(c) back to f1k1');
  // Extra round 2 edges.
  await p.locator('[data-timeline] button', { hasText: 'Daha çox' }).click(); await p.waitForTimeout(1200);
  await state('(d) more after the reset');
  await p.locator('[data-timeline] button[aria-expanded]').click(); await p.waitForTimeout(500);
  await state('(e) closed');
  await p.locator('[data-timeline] button[aria-expanded]').click(); await p.waitForTimeout(800);
  await state('(e) reopened in the same kvartal');
  await chip('Hamısı').click(); await p.waitForTimeout(1200);
  await state('(f) active chip again');
  await p.locator('[data-timeline] button', { hasText: 'Daha çox' }).click();
  await chip('Hamısı').click(); await p.waitForTimeout(2000);
  await state('(g) «Daha çox» and the active chip at once');
  await chip('Hamısı').dblclick(); await p.waitForTimeout(1200);
  await state('(h) active chip double click');
  await p.locator('[data-timeline] button', { hasText: 'Daha çox' }).click(); await p.waitForTimeout(1200);
  await state('(i) more');
  await p.locator('main nav ol a').first().click(); await p.waitForTimeout(2000);
  await p.locator('main a[href="/orchards/f1k1"]').first().click({ timeout: 10000 }).catch(() => console.log('  no f1k1 link'));
  await p.waitForTimeout(2500);
  await state('(j) list and back to f1k1 by links');
  await p.goBack(); await p.waitForTimeout(1500);
  await p.goForward(); await p.waitForTimeout(2500);
  await state('(k) browser back and forward');
  await p.context().close();
}

try {
  if (which !== 'app') await proto();
  if (which !== 'proto') await app();
} finally {
  await browser.close();
}
