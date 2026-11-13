// Gate S3 B13b round 1: the prototype kvartal detail for the QA logins of the owner data (view roles), under «Bütün
// bağlar» when the login has it, else the first orchard. Prints the farm menu, the read-only banner with its box and
// style, the breadcrumb, the buttons in main and the first lines. Also Escape and a double click on the breadcrumb.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b13/gate-b13b-proto-roles.mjs [width] [emails ...]
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL } from '../proto.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = process.argv.slice(3).length ? process.argv.slice(3) : ['qa-baxis@qa.az', 'qa-muhasib@qa.az', 'qa-aqronom@qa.az', 'qa-operator@qa.az'];
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const browser = await chromium.launch();
const dump = (p) => p.evaluate(() => {
  const vis = (e) => e.offsetParent !== null;
  const main = document.querySelector('main') ?? document.body;
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const banner = [...document.querySelectorAll('div')].filter((e) => vis(e) && /^Bu modulda rolunuz/.test(e.innerText.trim()) && e.querySelector('i, svg')).map((e) => { const s = getComputedStyle(e); return `«${e.innerText.trim().slice(0, 50)}…» ${box(e)} ${s.fontSize} ${s.color} bg ${s.backgroundColor} bd ${s.borderTopColor} r ${s.borderTopLeftRadius} pad ${s.padding} m ${s.margin}`; });
  const crumb = [...main.querySelectorAll('div')].filter((e) => vis(e) && (e.innerText.match(/›/g) ?? []).length >= 2 && e.innerText.length < 160).sort((a, b) => a.innerText.length - b.innerText.length)[0];
  const buttons = [...main.querySelectorAll('button')].filter(vis).map((e) => `«${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 30)}» ${box(e)}`).filter((t) => !/^«»/.test(t)).slice(0, 14);
  const lines = main.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
  return { crumb: crumb ? `${crumb.innerText.replace(/\s+/g, ' ')} ${box(crumb)}` : null, banner, buttons, head: lines.slice(0, 22).join(' | ') };
});
try {
  for (const email of emails) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((s) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
    const p = await context.newPage();
    try {
      await p.goto(PROTO_URL);
      await p.locator('input').first().fill(email);
      await p.locator('input[type=password]').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForTimeout(1500);
      const navs = await p.locator('.agri-nav').allInnerTexts();
      console.log(`== ${email} ${width}: nav ${JSON.stringify(navs.map((n) => n.trim()))}`);
      if (!navs.some((n) => n.includes('Bağlar & Torpaq'))) { console.log('  no «Bağlar & Torpaq»'); continue; }
      await protoNav(p, width, 'Bağlar & Torpaq');
      // Farm menu: the second header button.
      await p.locator('header button').nth(1).click();
      await p.waitForTimeout(400);
      const items = await p.locator('header .agri-row').allInnerTexts();
      console.log('  farm menu', JSON.stringify(items.map((t) => t.replace(/\s+/g, ' ').trim())));
      const all = p.locator('header .agri-row').getByText('Bütün bağlar', { exact: true });
      if (await all.count()) await all.first().click(); else await p.keyboard.press('Escape');
      await p.waitForTimeout(900);
      console.log('  header', (await p.locator('header').innerText()).replace(/\s+/g, ' ').slice(0, 60));
      const row =p.locator('main').getByText(/^1-ci kvartal$/).locator('visible=true').first();
      if (!(await row.count())) { console.log('  no «1-ci kvartal» row', (await dump(p)).head); continue; }
      await row.click();
      await p.waitForTimeout(1200);
      console.log('  detail', JSON.stringify(await dump(p), null, 1));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
      console.log('  after Escape crumb', (await dump(p)).crumb);
      const fruit = p.locator('main span', { hasText: /^Alma bağı$/ }).first();
      if (await fruit.count()) {
        await fruit.dblclick();
        await p.waitForTimeout(800);
        const d = await dump(p);
        console.log('  after dblclick fruit item: crumb', d.crumb, '| head', d.head.slice(0, 200));
      }
    } catch (e) {
      console.log('  ERR', e.message.slice(0, 300));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
