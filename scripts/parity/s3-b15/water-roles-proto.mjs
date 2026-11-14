// S3 B15a: where «Bu sezon su» leads for a role without «Suvarma & Göllər» in its menu (Mühasib) and for Aqronom /
// Baxış, in the prototype with the owner data: QA-SEZON «Alma bağı · 2-ci kvartal» (6 saat this season), opened from the
// list row. Prints the menu, the cell, and the page after the click.
// Usage: SHOOMLA_OWNER_DATA=<file> node water-roles-proto.mjs [width] [emails ...]
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = process.argv.slice(3).length ? process.argv.slice(3) : ['qa-muhasib@qa.az', 'qa-aqronom@qa.az', 'qa-baxis@qa.az'];
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const browser = await chromium.launch();
const crumb = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('main div')].filter((e) => e.offsetParent && (e.innerText.match(/›/g) ?? []).length >= 2 && e.innerText.length < 160).sort((a, b) => a.innerText.length - b.innerText.length)[0]; return c ? c.innerText.replace(/\s+/g, ' ') : null; });
try {
  for (const email of emails) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((s) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
    const p = await context.newPage();
    try {
      await p.goto(PROTO_URL);
      await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click(); await p.waitForTimeout(1500);
      show(`${email} nav`, (await p.locator('.agri-nav').allInnerTexts()).map((n) => n.trim()));
      await protoNav(p, width, 'Bağlar & Torpaq');
      const rows = p.locator('main').getByText(/^2-ci kvartal$/).locator('visible=true');
      const n = await rows.count();
      for (let i = 0; i < n; i += 1) {
        await rows.nth(i).click(); await p.waitForTimeout(1200);
        if ((await crumb(p) ?? '').includes('Alma bağı')) break;
        await p.goBack().catch(() => {});
      }
      show(`${email} crumb`, await crumb(p));
      const ws = p.locator('main button[title="Göllər bölməsinə keç"]');
      show(`${email} «Bu sezon su» button`, await ws.count() ? await ws.first().innerText() : 'none');
      if (await ws.count()) {
        await ws.first().click(); await p.waitForTimeout(1000);
        show(`${email} after click: page`, (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 8));
        show(`${email} after click: active nav`, await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].filter((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').map((e) => e.innerText.trim())));
      }
    } catch (e) {
      show(`${email} ERR`, e.message.slice(0, 200));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
