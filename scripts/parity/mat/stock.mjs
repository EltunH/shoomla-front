// M3 Anbar tab (Materiallar & Anbar › Anbar): header, category cards, machinery mirror, value strip, state cards,
// unpriced banner, search, state groups / material rows / location rows, footer; per farm and per role.
// Map: wiki/prototype/Materials Stock Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/mat/stock.mjs proto [width] [roles]
// Read-only: it clicks filters, types into the search and switches farms; nothing is saved.
import { readFileSync } from 'node:fs';
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const withRoles = process.argv[4] === 'roles';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** Every visible direct child of the view: size, background, first text lines. */
const view = (p, n = 30) =>
  p.evaluate((n) => {
    const v = [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent);
    if (!v) return null;
    return [...v.children].filter((e) => e.offsetParent).map((e) => {
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, bg: c.backgroundColor, text: e.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n) };
    });
  }, n);
const header = (p) =>
  p.evaluate(() => ({
    title: [...document.querySelectorAll('h1, div')].find((e) => e.offsetParent && e.innerText.trim() === 'Materiallar & Anbar' && e.children.length === 0)?.innerText,
    sub: [...document.querySelectorAll('div')].find((e) => e.offsetParent && /^3 vəziyyətli/.test(e.innerText.trim()))?.innerText,
    btns: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Anbar|Tara)$/.test(b.innerText.trim())).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.fontSize, c.fontWeight, c.padding, e.title]; }),
    banner: [...document.querySelectorAll('div')].find((e) => e.offsetParent && /YALNIZ BAXIR|Bu modulda/.test(e.innerText) && e.innerText.length < 300)?.innerText,
  }));
/** Category cards and state cards: text and styles. */
const cards = (p) =>
  p.evaluate(() => {
    const v = [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent);
    const grids = [...v.querySelectorAll(':scope > div, :scope > * > div')].filter((d) => d.offsetParent && getComputedStyle(d).display === 'grid');
    return grids.slice(0, 2).map((g) => ({ cols: getComputedStyle(g).gridTemplateColumns, cards: [...g.children].map((c) => { const s = getComputedStyle(c); const r = c.getBoundingClientRect(); return [c.innerText.replace(/\n+/g, ' | '), `${Math.round(r.width)}x${Math.round(r.height)}`, s.backgroundColor, s.borderLeft, s.borderTopColor, s.padding]; }) }));
  });
/** Group cards (state groups): header, material rows, open location rows. */
const groups = async (p) => ((await view(p, 6)) || []).filter((c) => /^\d+ qeyd$/.test(c.text[2] || '')).map((c) => c.text.slice(0, 3).join(' | '));
const locRows = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && getComputedStyle(d).paddingLeft === '48px').map((d) => { const s = getComputedStyle(d); return [d.innerText.replace(/\n+/g, ' | '), s.backgroundColor, s.padding]; }));

async function setFarm(p, name) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().click();
  await p.waitForTimeout(700);
  if (width < 960) { await p.keyboard.press('Escape'); }
}

async function protoAs(email) {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
  await p.locator('input').first().fill(email);
  await p.locator('input[type=password]').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

try {
  if (withRoles) {
    for (const email of ['qa-operator@qa.az', 'qa-muhasib@qa.az', 'qa-baxis@qa.az', 'qa-aqronom@qa.az']) {
      const p = await protoAs(email);
      const navs = await p.locator('.agri-nav').allInnerTexts();
      show(`R ${email} nav has materials`, navs.some((n) => n.includes('Materiallar')));
      if (navs.some((n) => n.includes('Materiallar'))) {
        await protoNav(p, width, 'Materiallar & Anbar');
        show(`R ${email} header`, await header(p));
        show(`R ${email} view`, (await view(p, 8)).map((c) => c.text.join(' | ')));
        show(`R ${email} row buttons`, await p.locator('button').evaluateAll((a) => a.filter((b) => b.offsetParent && /^(Transfer|Sayım|Toplu qiymət ver)$/.test(b.innerText.trim())).map((b) => b.innerText.trim())));
        show(`R ${email} search ph`, await p.locator('.agri-view input').first().getAttribute('placeholder'));
      }
      await p.context().close();
    }
  } else {
    const p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    show('S0 header', await header(p));
    show('S1 view', await view(p));
    show('S2 cards', await cards(p));
    show('S3 groups', await groups(p));
    // Expand the first material row of every group.
    const firstRows = p.locator('.agri-view div.agri-row');
    const n = await firstRows.count();
    for (let i = 0; i < Math.min(n, 40); i++) { await firstRows.nth(i).click(); await p.waitForTimeout(80); }
    show('S4 location rows', await locRows(p));
    show('S4b row buttons', await p.locator('.agri-view div.agri-row button').evaluateAll((a) => a.filter((b) => b.offsetParent).slice(0, 6).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim(), Math.round(r.width), Math.round(r.height), c.color, c.padding, c.fontSize, e.title]; })));
    show('S4c orphan chips', await p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.offsetParent && /^(diqqət|silinmiş cərgəyə istinad)$/.test(s.innerText.trim())).map((s) => [s.innerText.trim(), s.closest('div').innerText.replace(/\n+/g, ' | ').slice(0, 120)])));
    // Search: name, price text, location, no match.
    const q = p.locator('.agri-view input').first();
    for (const v of ['parsinka', '0,5', 'anbarı', 'zzz', '  ']) {
      await q.fill(v); await q.dispatchEvent('change'); await p.waitForTimeout(400);
      show(`Q «${v}»`, { chip: await p.evaluate(() => [...document.querySelectorAll('span.tnum')].find((s) => s.offsetParent && /^\d+ qeyd$/.test(s.innerText) && getComputedStyle(s).backgroundColor === 'rgb(220, 252, 231)')?.innerText), clear: await p.locator('button', { hasText: '× Təmizlə' }).count(), groups: await groups(p) });
    }
    await p.locator('button', { hasText: '× Təmizlə' }).first().click().catch(() => {});
    await p.waitForTimeout(300);
    // State card toggle: click «Yararsız» twice.
    await p.locator('.agri-view').getByText('Qırılıb / korlanıb', { exact: true }).first().click(); await p.waitForTimeout(400);
    show('F1 state Yararsız on', { groups: await groups(p), cards: await cards(p) });
    await p.locator('.agri-view').getByText('Qırılıb / korlanıb', { exact: true }).first().click(); await p.waitForTimeout(400);
    show('F2 state off', await groups(p));
    // Categories.
    for (const c of ['Ting', 'Gübrə-dərman', 'Texnika', 'Aqreqat', 'İnventar']) {
      await p.locator('.agri-view').getByText(c, { exact: true }).first().click(); await p.waitForTimeout(400);
      show(`C ${c}`, (await view(p, 14)).map((x) => `${x.box} ${x.text.join(' | ')}`));
      await p.locator('.agri-view').getByText(c, { exact: true }).first().click(); await p.waitForTimeout(300);
    }
    // Farms.
    for (const f of ['Şamaxı Bağı', 'Test', 'Bütün bağlar']) {
      await setFarm(p, f).catch((e) => show(`farm ${f} ERR`, e.message.slice(0, 120)));
      show(`G ${f} view`, (await view(p, 10)).map((x) => `${x.box} ${x.text.join(' | ')}`));
      show(`G ${f} row buttons`, await p.locator('button').evaluateAll((a) => a.filter((b) => b.offsetParent && /^(Transfer|Sayım|Toplu qiymət ver|Alış)$/.test(b.innerText.trim())).map((b) => b.innerText.trim())));
    }
  }
} finally {
  await browser.close();
}
