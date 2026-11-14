// S3 B15 inventory confirmation: the prototype states the first draft runs could not reach.
// (A) Sahib under «Bütün bağlar» (switcher = second header button, option «Bütün bağlar»; the header is checked):
//     cells, «Sahədəki materiallar», «Tarixçə», a return try (does the prototype write under «Bütün bağlar»?).
// (B) qa-aqronom@qa.az: the kvartal detail opened from the list row (his scope «QA-SEZON»), cells, field list, a
//     return try, timeline head.
// (C) phone only: the session flags without a reload: timeline open + «Əkmə & itki», breadcrumb orchard → list →
//     another kvartal card; the same for the field-material list; the empty-filter text at this width.
// Throwaway browser contexts seeded with the owner export; writes land only in that context's localStorage.
// Usage: SHOOMLA_OWNER_DATA=<file> node cells-proto-extra.mjs [width] [part]   (part: all | allfarms | aqronom | phone)
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const browser = await chromium.launch();

async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((s) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  await protoNav(p, width, 'Bağlar & Torpaq');
  return p;
}
const headerText = async (p) => (await p.locator('header').innerText()).replace(/\s+/g, ' ').slice(0, 80);
async function pickFarm(p, name) {
  await p.locator('header button').nth(1).click(); await p.waitForTimeout(400);
  const items = (await p.locator('header .agri-row').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click(); await p.waitForTimeout(900);
  return items;
}
const cells = (p) => p.evaluate(() => {
  const g = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).gridTemplateColumns.split(' ').length === 2 && /^Sortlar/.test(d.innerText.trim()));
  return g ? [...g.children].map((c) => `${c.children[0]?.innerText} = ${c.children[1]?.innerText.replace(/\n/g, ' | ')}${c.children[2] ? ' [+] ' + c.children[2].innerText : ''}`) : null;
});
const crumb = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('main div')].filter((e) => e.offsetParent && (e.innerText.match(/›/g) ?? []).length >= 2 && e.innerText.length < 160).sort((a, b) => a.innerText.length - b.innerText.length)[0]; return c ? c.innerText.replace(/\s+/g, ' ') : null; });
const banner = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].some((e) => e.offsetParent && /^Bu modulda rolunuz/.test(e.innerText.trim())));
const matsState = (p) => p.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Sahədəki materiallar/.test(e.innerText.trim()));
  if (!b) return null;
  const wrap = b.parentElement;
  const rows = [...wrap.querySelectorAll('div')].filter((d) => getComputedStyle(d).borderBottomStyle === 'solid' && getComputedStyle(d).borderBottomColor === 'rgb(248, 250, 252)' && d.querySelector('button'));
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; };
  return { head: b.innerText.trim(), headBox: box(b), rows: rows.map((r) => `${r.innerText.replace(/\n/g, ' | ')} [${box(r)}]`) };
});
const tl = (p) => p.evaluate(() => {
  const h = [...document.querySelectorAll('main span')].filter((s) => s.offsetParent && s.innerText.trim() === 'Tarixçə').at(-1);
  const chips = [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Hamısı|Sahə işləri|Əkmə & itki|Struktur) · \d+$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()}${getComputedStyle(b).backgroundColor === 'rgb(15, 23, 42)' ? ' (on)' : ''} ${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.x)},${Math.round(r.y)}`; });
  const rows = [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && d.firstElementChild && d.firstElementChild.tagName === 'SPAN' && getComputedStyle(d.firstElementChild).width === '9px' && getComputedStyle(d.firstElementChild).borderRadius === '50%');
  const empty = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && d.innerText.trim() === 'Bu süzgəcdə hadisə yoxdur.' && !d.children.length);
  const more = [...document.querySelectorAll('main button')].find((b) => b.offsetParent && /^Daha çox göstər/.test(b.innerText.trim()));
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; };
  return { head: h ? h.closest('div').innerText.replace(/\n/g, ' | ') : null, chips, rows: rows.length, firstRows: rows.slice(0, 3).map((r) => `${r.innerText.replace(/\n/g, ' | ')} [${box(r)}]`),
    empty: empty ? `${empty.innerText} ${getComputedStyle(empty).fontSize} ${getComputedStyle(empty).color} pad ${getComputedStyle(empty).padding} ${box(empty)}` : null, more: more ? `${more.innerText.trim()} ${box(more)}` : null };
});
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText));
const modalOpen = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-modal-card')].some((e) => e.getBoundingClientRect().width > 0));
const matHead = (p) => p.locator('main button', { hasText: /^Sahədəki materiallar/ }).first();
const tlHead = (p) => p.locator('main span', { hasText: /^Tarixçə$/ }).last();
const chip = (p, name) => p.locator('main button', { hasText: new RegExp('^' + name + ' · ') }).first();
async function returnTry(p, tag) {
  if (!(await matHead(p).count())) { show(`${tag} return try`, 'no field list'); return; }
  if (!(await matsState(p)).rows.length) { await matHead(p).click(); await p.waitForTimeout(400); }
  const before = (await matsState(p)).rows[0];
  await p.locator('main button', { hasText: /^Anbara qaytar$/ }).first().click(); await p.waitForTimeout(400);
  const i = p.locator('.agri-modal-card input').last(); await i.fill('1'); await i.press('Tab');
  await p.locator('.agri-modal-card button', { hasText: /^Anbara qaytar$/ }).last().click(); await p.waitForTimeout(800);
  show(`${tag} return try`, { before, toasts: await toasts(p), open: await modalOpen(p), after: (await matsState(p)).rows[0] });
}
/** Phone: a kvartal card of the list (as cells-proto.mjs openKv, without the reload). */
async function phoneCard(p, prod, label) {
  const card = await p.evaluateHandle(({ prod, label }) => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).borderRadius === '12px' && getComputedStyle(d).cursor === 'pointer' && d.innerText.split('\n')[0].trim() === label && d.innerText.includes(prod + ' ·')), { prod, label });
  if (!card.asElement()) throw new Error(`no card ${prod} ${label}`);
  await card.asElement().click(); await p.waitForTimeout(1000);
}
/** Back to the list without a reload: the breadcrumb's first item (orchard → `landSel {}`, P:10628-10633). */
async function crumbHome(p) {
  const first = await p.evaluateHandle(() => { const c = [...document.querySelectorAll('main div')].filter((e) => e.offsetParent && (e.innerText.match(/›/g) ?? []).length >= 2 && e.innerText.length < 160).sort((a, b) => a.innerText.length - b.innerText.length)[0]; return c ? [...c.querySelectorAll('span')].find((s) => s.innerText.trim() && s.innerText.trim() !== '›') : null; });
  await first.asElement().click(); await p.waitForTimeout(900);
}

try {
  if (part === 'all' || part === 'allfarms') {
    const p = await protoAs('');
    show('A farm menu', await pickFarm(p, 'Bütün bağlar'));
    show('A header after switch', await headerText(p));
    // The header search switches the scope to the hit's orchard (first run, extra-1280 «A … header»), so the
    // detail is opened from the list row under «Bütün bağlar», as a user does.
    for (const [label, prefix] of [['1-ci kvartal', 'Quba Bağı › Alma bağı'], ['2-ci kvartal', 'QA-SEZON › Alma bağı'], ['4-cü kvartal', 'Quba Bağı › Alma bağı']]) {
      const exact = new RegExp('^' + label + '$');
      const n = await p.locator('main').getByText(exact).locator('visible=true').count();
      let found = false;
      for (let i = 0; i < n && !found; i += 1) {
        await p.locator('main').getByText(exact).locator('visible=true').nth(i).click(); await p.waitForTimeout(1200);
        const c = await crumb(p);
        if (c && c.startsWith(prefix)) { found = true; break; }
        await crumbHome(p);
      }
      show(`A ${prefix} ${label} found`, found);
      if (!found) continue;
      show(`A ${prefix} ${label} header`, await headerText(p));
      show(`A ${prefix} ${label} crumb / banner`, { crumb: await crumb(p), banner: await banner(p) });
      show(`A ${prefix} ${label} cells`, await cells(p));
      show(`A ${prefix} ${label} mats`, await matsState(p));
      show(`A ${prefix} ${label} tl`, (await tl(p)).head);
      if (label === '4-cü kvartal') {
        await returnTry(p, `A ${prefix} ${label}`);
        show('A header after the return try', await headerText(p));
        const ws = p.locator('main button[title="Göllər bölməsinə keç"]');
        show('A «Bu sezon su» buttons here', await ws.count());
      }
      await crumbHome(p);
      show(`A after crumb home header`, await headerText(p));
    }
    await p.context().close();
  }
  if (part === 'all' || part === 'aqronom') {
    const p = await protoAs('qa-aqronom@qa.az');
    show('B header', await headerText(p));
    show('B nav', (await p.locator('.agri-nav').allInnerTexts()).map((n) => n.trim()));
    const row = p.locator('main').getByText(/^1-ci kvartal$/).locator('visible=true').first();
    show('B list «1-ci kvartal» rows', await p.locator('main').getByText(/^1-ci kvartal$/).locator('visible=true').count());
    await row.click(); await p.waitForTimeout(1200);
    show('B crumb / banner', { crumb: await crumb(p), banner: await banner(p) });
    show('B buttons in the card head', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Əkmə qeyd et|Redaktə|Sil)$/.test(b.innerText.trim())).map((b) => b.innerText.trim())));
    show('B cells', await cells(p));
    show('B mats', await matsState(p));
    if (await matHead(p).count()) { await matHead(p).click(); await p.waitForTimeout(400); show('B mats open', await matsState(p)); }
    await returnTry(p, 'B aqronom');
    show('B tl', await tl(p));
    await tlHead(p).click(); await p.waitForTimeout(400);
    show('B tl open', await tl(p));
    await p.context().close();
  }
  if (phone && (part === 'all' || part === 'phone')) {
    const p = await protoAs('');
    await phoneCard(p, 'Alma', '1-ci kvartal');
    show('C1 crumb', await crumb(p));
    await tlHead(p).click(); await p.waitForTimeout(400);
    show('C1 tl open', await tl(p));
    await chip(p, 'Əkmə & itki').click(); await p.waitForTimeout(400);
    show('C2 Əkmə & itki', await tl(p));
    await crumbHome(p);
    show('C3 after crumb home: crumb', await crumb(p));
    await phoneCard(p, 'Alma', '4-cü kvartal');
    show('C4 next kvartal (no reload) crumb', await crumb(p));
    show('C4 tl (open and filter kept?)', await tl(p));
    show('C4 mats (closed?)', await matsState(p));
    await matHead(p).click(); await p.waitForTimeout(400);
    show('C5 mats opened', await matsState(p));
    await crumbHome(p);
    await phoneCard(p, 'Şaftalı', '2-ci kvartal');
    show('C6 Şaftalı 2 (no reload): mats open kept?', await matsState(p));
    show('C6 tl', await tl(p));
    // Empty filter at 390: Quba «Nar bağı · 1-ci kvartal» (one structure event) with «Sahə işləri · 0», no reload.
    await crumbHome(p);
    await phoneCard(p, 'Nar', '1-ci kvartal');
    show('C7 crumb', await crumb(p));
    show('C7 tl', await tl(p));
    await chip(p, 'Sahə işləri').click(); await p.waitForTimeout(400);
    show('C8 Sahə işləri · 0', await tl(p));
    await tlHead(p).dblclick(); await p.waitForTimeout(400);
    show('C9 head dblclick', await tl(p));
    show('C10 scroll', await p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth}`));
    await p.context().close();
  }
} finally {
  await browser.close();
}
