// Group BF step BF0, second pass: what `bf0-alerts-proto.mjs` left open. Every farm's count (an empty list), the
// Aqronom's rows and the «Suvarma» rows (no chip of their own), a bell click by roles without the nav item (Mühasib,
// Operator), a norma-altı and a doza row click, the row at 390 px. Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/bf/bf0b-alerts-proto.mjs [width]
import { chromium, LOGINS, openAs, show, wait, step, mainLines } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const rowsOf = (p) =>
  p.evaluate(() => [...(document.querySelector('main') ?? document.body).querySelectorAll('div.agri-row')].filter((r) => r.querySelector('button')).map((r) => {
    const t = r.children[1]?.innerText.split('\n').map((x) => x.trim()).filter(Boolean) ?? [];
    const box = r.getBoundingClientRect();
    return { title: t[0], sub: t.slice(1).join(' / '), cat: r.children[2]?.innerText.trim(), box: `${Math.round(box.width)}x${Math.round(box.height)}` };
  }));
const headOf = (p) => p.evaluate(() => [...document.querySelectorAll('main span')].map((s) => s.innerText.trim()).find((s) => /aktiv siqnal$|Aktiv xəbərdarlıq yoxdur/.test(s)) ?? null);
const openBell = async (p) => { const b = p.locator('header button[title="Xəbərdarlıqlar"]'); if (!(await b.isVisible())) return 'no bell'; await b.click(); await wait(p, 900); return (await mainLines(p, 1)).join(''); };
const farms = (p) => p.evaluate(() => [...document.querySelectorAll('div.agri-row')].map((r) => r.innerText.split('\n')[0].trim()).filter(Boolean));

try {
  if (width >= 820) {
    await step('F every farm (Sahib)', async () => {
      const p = await openAs(browser, width, LOGINS.sahib);
      await openBell(p);
      await p.locator('header button').nth(1).click(); await wait(p, 400);
      const list = await farms(p);
      show('F farm list', list);
      await p.keyboard.press('Escape'); await wait(p, 200);
      await p.locator('header button').nth(1).click(); await wait(p, 300);
      for (const f of list) {
        await p.locator('div.agri-row', { hasText: f }).first().click(); await wait(p, 900);
        const rows = await rowsOf(p);
        show(`F ${f}`, { head: await headOf(p), rows: rows.length, cats: [...new Set(rows.map((r) => r.cat))] });
        await p.locator('header button').nth(1).click(); await wait(p, 300);
      }
      await p.context().close();
    });

    await step('Q qa-aqronom rows', async () => {
      const q = await openAs(browser, width, LOGINS.qaAqronom);
      show('Q bell click', await openBell(q));
      await q.locator('.agri-nav', { hasText: 'Xəbərdarlıqlar' }).first().click(); await wait(q, 1200);
      show('Q head', await headOf(q));
      const rows = await rowsOf(q);
      show('Q rows', rows.length);
      rows.forEach((r, i) => show(`Q row ${i + 1}`, r));
      const irr = q.locator('main div.agri-row', { hasText: 'suvarma' });
      show('Q suvarma rows', await irr.count());
      if (await irr.count()) {
        const t = (await irr.first().innerText()).split('\n')[0];
        await irr.first().click(); await wait(q, 1000);
        show(`Q click «${t}»`, await mainLines(q, 4));
      }
      await q.context().close();
    });

    for (const [who, email] of [['Mühasib test', LOGINS.muhasib], ['Operator kamran', LOGINS.operator]]) {
      await step(`B ${who} bell click`, async () => {
        const q = await openAs(browser, width, email);
        const before = (await mainLines(q, 1)).join('');
        show(`B ${who}`, { before, after: await openBell(q), head: await headOf(q) });
        const rows = await rowsOf(q);
        show(`B ${who} rows`, { n: rows.length, cats: [...new Set(rows.map((r) => r.cat))] });
        await q.context().close();
      });
    }

    await step('W norma-altı row click', async () => {
      const p = await openAs(browser, width, LOGINS.sahib);
      await openBell(p);
      const r = p.locator('main div.agri-row', { hasText: 'norma altı' }).first();
      if (await r.count()) {
        const t = (await r.innerText()).split('\n')[0];
        await r.click(); await wait(p, 1200);
        const dlg = await p.evaluate(() => { const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && d.getBoundingClientRect().width > 300 && /rgba\(15, 23, 42/.test(getComputedStyle(d).backgroundColor)).at(-1); return ov ? ov.innerText.split('\n').filter(Boolean).slice(0, 4) : null; });
        show(`W click «${t}»`, { main: await mainLines(p, 3), dialog: dlg });
      } else show('W', 'no norma-altı row');
      await p.context().close();
    });
  } else {
    await step('P phone', async () => {
      const p = await openAs(browser, width, LOGINS.sahib);
      show('P bell', await p.evaluate(() => { const b = document.querySelector('header button[title="Xəbərdarlıqlar"]'); return b && b.offsetParent ? 'shown' : 'hidden or absent'; }));
      show('P open', await openBell(p));
      show('P head', await headOf(p));
      const rows = await rowsOf(p);
      show('P rows', rows.length);
      rows.slice(0, 4).forEach((r, i) => show(`P row ${i + 1}`, r));
      show('P overflow', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
      show('P chips', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => /· \d+$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()}@${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`; })));
      await p.context().close();
    });
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
