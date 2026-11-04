import { readFileSync } from 'node:fs';
import { chromium, openApp, flat, btnInfo, protoNav, PLIST, PPANEL } from './h.mjs';
const W = 1280;
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width: W, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
  await p.locator('input').first().fill(email);
  await p.locator('input[type=password]').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}
for (const email of ['qa-baxis@qa.az', 'qa-aqronom@qa.az', 'qa-operator@qa.az', 'qa-muhasib@qa.az']) {
  try {
    const p = await protoAs(email);
    const navs = await p.locator('.agri-nav').allInnerTexts();
    console.log('P', email, 'nav', JSON.stringify(navs), 'head', flat(await p.locator('body').innerText()).slice(0, 120));
    if (navs.some(n => n.includes('Əkmələr'))) {
      await protoNav(p, W);
      console.log('P', email, 'top', flat(await p.locator('body').innerText()).match(/Bu modulda[^|]*/g));
      await p.locator(PLIST).locator('.agri-row').first().click(); await p.waitForTimeout(500);
      const panel = p.locator(PPANEL);
      const rows = panel.locator('.agri-row'); if (await rows.count()) { await rows.first().click(); await p.waitForTimeout(300); }
      console.log('P', email, 'panel', flat(await panel.innerText()).slice(0, 600));
      console.log('P', email, 'header btns', JSON.stringify(await p.locator('button').evaluateAll(els => els.filter(e => e.offsetParent).map(e => e.innerText.trim()).filter(t => /Əkmə|Yeni/.test(t)))));
      await p.locator('button', { hasText: 'İdarə et' }).click(); await p.waitForTimeout(500);
      const sz = p.locator('[data-screen-label="Sezonlar"]');
      await sz.locator('button', { hasText: 'Kvartallar (' }).first().click(); await p.waitForTimeout(300);
      console.log('P', email, 'sz btns', JSON.stringify(await sz.locator('button').allInnerTexts()));
      console.log('P', email, 'mat inputs disabled', JSON.stringify(await sz.locator('input[type=number]').evaluateAll(els => els.map(e => e.disabled))));
    }
    await p.context().close();
  } catch (e) { console.log('P ERR', email, e.message.slice(0, 300)); }
}
for (const email of ['baxis@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'muhasib@shoomla.az']) {
  try {
    const a = await openApp(browser, '/plantings?parcel=f1k1', W, 900, email);
    await a.waitForTimeout(1200);
    console.log('A', email, 'url', a.url());
    const nav = await a.locator('nav').allInnerTexts();
    console.log('A', email, 'nav', flat(nav.join(' / ')).slice(0, 300));
    if (a.url().includes('/plantings')) {
      console.log('A', email, 'callout', flat(await a.locator('main').innerText()).match(/Bu modulda[^|]*/g));
      const panel = a.locator('section[aria-label="Alma · 1-ci kvartal"]');
      await panel.locator('li > button').first().click(); await a.waitForTimeout(300);
      console.log('A', email, 'panel', flat(await panel.innerText()).slice(0, 600));
      console.log('A', email, 'header', JSON.stringify(await a.locator('main button').evaluateAll(els => els.map(e => e.innerText.trim()).filter(t => /Əkmə|Yeni/.test(t)))));
      await a.locator('button', { hasText: 'İdarə et' }).click(); await a.waitForTimeout(800);
      const sz = a.locator('section[aria-label="Sezonlar"]');
      await sz.locator('button', { hasText: 'Kvartallar (' }).first().click(); await a.waitForTimeout(300);
      console.log('A', email, 'sz btns', JSON.stringify(await sz.locator('button').allInnerTexts()));
      console.log('A', email, 'mat inputs disabled', JSON.stringify(await sz.locator('input[type=number]').evaluateAll(els => els.map(e => e.disabled))));
    }
    await a.context().close();
  } catch (e) { console.log('A ERR', email, e.message.slice(0, 300)); }
}
await browser.close();
