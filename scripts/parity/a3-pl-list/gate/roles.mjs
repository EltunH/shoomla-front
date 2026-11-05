// A3-PLL gate: the list and KPI cards per role. Prototype: owner-data users (QA-SEZON has empty parcels); app: demo
// users on Şamaxı Bağı (f2k4 empty). Prints KPI, «+ Əkmə» count and the callout per role.
// Usage: node scripts/parity/a3-pl-list/gate/roles.mjs [proto|app]
import { readFileSync } from 'node:fs';
import { chromium, openApp, protoFarm, protoNav, PLIST } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
const flat = (s) => s.replace(/\n+/g, ' | ');
try {
  if (side === 'proto') {
    const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
    const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
    for (const email of ['qa-baxis@qa.az', 'resad@qa.az', 'qa-aqronom@qa.az', 'qa-operator@qa.az', 'qa-muhasib@qa.az']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
      const p = await context.newPage();
      await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
      await p.locator('input').first().fill(email);
      await p.locator('input[type=password]').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForTimeout(1500);
      const navs = await p.locator('.agri-nav').allInnerTexts();
      if (!navs.some((n) => n.includes('Əkmələr'))) {
        console.log('P', email, 'no Əkmələr in nav');
        await context.close();
        continue;
      }
      await protoNav(p, 1280);
      try { await protoFarm(p, 'QA-SEZON'); } catch { console.log('P', email, 'no QA-SEZON in farm switcher'); }
      const kpi = flat(await p.locator('.agri-view > div:first-child').innerText());
      const adds = await p.locator(PLIST).getByRole('button', { name: '+ Əkmə', exact: true }).count();
      console.log('P', email, 'KPI', kpi, '| «+ Əkmə»', adds, '| callout', JSON.stringify(flat(await p.locator('body').innerText()).match(/Bu modulda[^|]*/g)));
      await context.close();
    }
  } else {
    for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'muhasib@shoomla.az']) {
      const a = await openApp(browser, '/plantings', 1280, 900, email);
      await a.waitForTimeout(1000);
      if (!a.url().includes('/plantings')) {
        console.log('A', email, 'redirected to', a.url());
        await a.context().close();
        continue;
      }
      await a.getByRole('button', { name: /Quba Bağı/ }).first().click();
      await a.waitForTimeout(300);
      await a.getByText('Şamaxı Bağı', { exact: true }).last().click();
      await a.waitForTimeout(1200);
      const kpi = flat(await a.locator('main .grid.grid-cols-3').innerText());
      const adds = await a.getByRole('button', { name: '+ Əkmə', exact: true }).count();
      console.log('A', email, 'KPI', kpi, '| «+ Əkmə»', adds, '| callout', JSON.stringify(flat(await a.locator('main').innerText()).match(/Bu modulda[^|]*/g)));
      await a.context().close();
    }
  }
} finally {
  await browser.close();
}
