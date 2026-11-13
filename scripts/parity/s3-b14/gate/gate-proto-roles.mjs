// Gate S3 B14a round 1: the prototype sort finder for every QA role of the owner data (view roles, Operator).
// Read-only (throwaway contexts). Usage: SHOOMLA_OWNER_DATA=<file> node gate-proto-roles.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

try {
  for (const email of ['qa-baxis@qa.az', 'qa-aqronom@qa.az', 'qa-muhasib@qa.az', 'qa-operator@qa.az']) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    try {
      await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
      const p = await context.newPage();
      await p.goto(PROTO_URL);
      await p.locator('input').first().fill(email);
      await p.locator('input[type=password]').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForTimeout(1500);
      const nav = await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).count();
      show(`${email} module in nav`, nav);
      if (!nav) continue;
      await protoNav(p, width, 'Bağlar & Torpaq');
      const filtr = p.locator('main button').filter({ hasText: /^Filtr/ }).first();
      show(`${email} filtr count`, await p.locator('main button').filter({ hasText: /^Filtr/ }).count());
      await filtr.click(); await p.waitForTimeout(500);
      const chips = await p.evaluate(() => { const t = [...document.querySelectorAll('main span')].find((e) => e.innerText.trim() === 'Sort tapıcı'); const row = t?.parentElement.nextElementSibling; return row ? [...row.querySelectorAll('button')].map((b) => b.innerText.trim()) : null; });
      show(`${email} chips`, chips);
      if (chips?.[0]) {
        await p.locator('main button').filter({ hasText: new RegExp(`^${chips[0]}$`) }).first().click(); await p.waitForTimeout(500);
        show(`${email} after pick`, await filtr.innerText());
        show(`${email} hits`, await p.evaluate(() => { const t = [...document.querySelectorAll('main span')].find((e) => e.innerText.trim() === 'Sort tapıcı'); const box = t?.parentElement.nextElementSibling?.nextElementSibling; return box ? box.innerText.trim().split('\n').slice(0, 6) : null; }));
        show(`${email} toasts`, await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => /icazə|hüququ|baxış rejimi/i.test(e.innerText ?? '') && e.children.length === 0).map((e) => e.innerText.trim()).slice(0, 3)));
      }
    } catch (e) { show(`${email} ERR`, e.message.slice(0, 160)); }
    finally { await context.close(); }
  }
} finally {
  await browser.close();
}
