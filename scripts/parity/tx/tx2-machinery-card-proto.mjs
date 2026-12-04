// Group TX slice TX2 (inventory): the opened machine card of the prototype, live: panel frame, due box, KPI cards
// (styles, bar, colours per state), the detail tab bar (state kept across cards), the action buttons («Baxım yaz»,
// «Redaktə», «Xərc yaz» and where it lands), the «Xərclər» / «Dəyər» / «Baxım» bodies with their row styles, the
// delete link, for Quba Bağı and every QA-SEZON machine (whole-year amortization, a target with no service row, a past
// inspection date), «Bütün bağlar» (QA-Traktor due). Map: `wiki/prototype/Machinery Logic.md` §3, §6.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx2-machinery-card-proto.mjs [width]
//   env TX_ONLY=<regex>: only the steps whose tag matches.
import { LOGINS, openAs, nav, farm, show, wait, drawer } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => { if (process.env.TX_ONLY && !new RegExp(process.env.TX_ONLY).test(tag)) return; try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** The open card: frame, due box, KPI cards with styles and bar, tab bar, buttons, body rows. */
const card = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('main div')].find((d) => d.style.padding === '12px 16px' && d.nextElementSibling && d.nextElementSibling.style.padding === '0px 16px 16px');
    if (!h) return null;
    const pn = h.nextElementSibling;
    const cs = (e, k) => (e ? k.map((x) => `${x} ${getComputedStyle(e)[x]}`).join('; ') : null);
    const bx = (e) => (e ? `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}@${Math.round(e.getBoundingClientRect().x)},${Math.round(e.getBoundingClientRect().y)}` : null);
    const inner = pn.firstElementChild;
    const due = [...pn.querySelectorAll('div')].find((d) => /^BAXIM VAXTIDIR/.test(d.innerText.trim()) && d.children.length <= 3);
    const kpis = [...pn.querySelectorAll('div')].filter((d) => d.style.borderRadius === '12px' && d.style.padding === '12px 14px');
    const grid = kpis[0]?.parentElement;
    const tabBtns = [...pn.querySelectorAll('button')].filter((b) => /^(İş tarixçəsi|Xərclər|Baxım|Dəyər)$/.test(b.innerText.trim()));
    const acts = [...pn.querySelectorAll('button')].filter((b) => /^(Baxım yaz|Redaktə|Xərc yaz|Texnikanı sil)$/.test(b.innerText.trim()));
    const rows = [...pn.querySelectorAll('div')].filter((d) => d.style.minHeight === '44px' && d.style.padding === '10px 14px');
    return {
      frame: { panel: cs(pn, ['padding']), inner: cs(inner, ['display', 'flexDirection', 'gap', 'borderTop', 'paddingTop']) },
      due: due ? { t: due.innerText.trim(), box: bx(due), st: cs(due, ['backgroundColor', 'border', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'color']), icon: `${due.querySelector('svg')?.getAttribute('class')} ${due.querySelector('svg')?.getBoundingClientRect().width} ${due.querySelector('svg') && getComputedStyle(due.querySelector('svg')).color}` } : null,
      grid: grid ? { st: cs(grid, ['display', 'gridTemplateColumns', 'gap']), cols: new Set(kpis.map((k) => Math.round(k.getBoundingClientRect().x))).size } : null,
      kpis: kpis.map((k) => {
        const bar = [...k.querySelectorAll('div')].find((d) => d.style.height === '6px');
        return {
          t: k.innerText.split('\n').map((x) => x.trim()).filter(Boolean).join(' / '), box: bx(k),
          st: cs(k, ['backgroundColor', 'border', 'borderRadius', 'padding']),
          lbl: cs(k.children[0], ['fontSize', 'fontWeight', 'color']), val: cs(k.children[1], ['fontSize', 'fontWeight', 'color']),
          sub: cs(k.lastElementChild, ['fontSize', 'fontWeight', 'color']),
          bar: bar ? `${cs(bar, ['backgroundColor', 'borderRadius'])}; fill ${bar.firstElementChild ? `${bar.firstElementChild.style.width} ${getComputedStyle(bar.firstElementChild).backgroundColor}` : 'none'}` : null,
        };
      }),
      tabs: tabBtns.map((b) => `${b.innerText.trim()}|${cs(b, ['fontSize', 'fontWeight', 'color', 'borderBottom', 'minHeight', 'padding'])}`),
      tabBar: tabBtns[0] ? cs(tabBtns[0].parentElement, ['display', 'borderBottom', 'gap', 'overflowX']) : null,
      acts: acts.map((b) => `${b.innerText.trim()}|${bx(b)}|${cs(b, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'border', 'borderRadius', 'padding', 'minHeight'])}|${b.querySelector('svg')?.getAttribute('class')}`),
      rows: rows.map((r) => `${r.innerText.replace(/\n/g, ' = ')}|${cs(r.firstElementChild, ['fontSize', 'color', 'fontWeight'])}|${cs(r.lastElementChild, ['fontSize', 'color', 'fontWeight'])}|${cs(r, ['backgroundColor', 'borderTop'])}`),
      body: pn.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    };
  });
const rowClick = async (p, i) => {
  await p.evaluate((i) => { const h = [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent); h.forEach((d, j) => d.toggleAttribute('data-tx-head', j === i)); }, i);
  await p.locator('[data-tx-head]').click(); await wait(p, 500);
};
const rowNames = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent).map((d) => d.innerText.split('\n')[0]));
const openByName = async (p, name) => { const i = (await rowNames(p)).indexOf(name); if (i < 0) throw new Error(`no row ${name}`); await rowClick(p, i); };
const tab = async (p, re) => { await p.locator('main button', { hasText: re }).first().click(); await wait(p, 500); };
const detTab = async (p, t) => { await p.locator('main button', { hasText: new RegExp(`^${t}$`) }).first().click(); await wait(p, 400); };

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await step('C1 Belarus', async () => {
    await openByName(p, 'Belarus MTZ-82');
    const c = await card(p); show('C1 card', { ...c, body: undefined });
    for (const t of ['Xərclər', 'Baxım', 'Dəyər']) {
      await detTab(p, t); const d = await card(p);
      show(`C1 ${t}`, { rows: d.rows, tabs: d.tabs, body: d.body.slice(d.body.indexOf('Xərc yaz') + 1) });
      if (t === 'Baxım') show('C1 Baxım table', await p.evaluate(() => { const hd = [...document.querySelectorAll('main div')].find((d) => /^TARIX\s*NƏ EDILDI/i.test(d.innerText.trim()) && d.children.length === 4); if (!hd) return null; const cs = getComputedStyle(hd); const r = hd.nextElementSibling; return { head: `${cs.display} ${cs.gridTemplateColumns} | ${cs.fontSize} ${cs.fontWeight} ${cs.color} ${cs.backgroundColor} ${cs.textTransform}`, row: r ? `${getComputedStyle(r).gridTemplateColumns} | ${[...r.children].map((k) => `${k.innerText}:${getComputedStyle(k).fontSize}/${getComputedStyle(k).fontWeight}/${getComputedStyle(k).color}`).join(' ; ')}` : null }; }));
    }
  });
  await step('C2 detail tab kept across cards', async () => {
    await detTab(p, 'Dəyər');
    await openByName(p, 'dwadwwq');
    const c = await card(p); show('C2 dwadwwq opens on', c.tabs.filter((t) => /fontWeight 700/.test(t)).map((t) => t.split('|')[0]));
    show('C2 dwadwwq KPIs', c.kpis.map((k) => `${k.t} | val ${k.val} | bar ${k.bar}`));
    await detTab(p, 'Xərclər'); show('C2 dwadwwq Xərclər rows', (await card(p)).rows.map((r) => r.split('|')[0]));
    await detTab(p, 'İş tarixçəsi');
  });
  await step('C3 Aqreqat card', async () => {
    await tab(p, /^Aqreqat ·/); await openByName(p, 'Test aqreqati');
    const c = await card(p); show('C3 aqreqat', { grid: c.grid, kpis: c.kpis.map((k) => k.t), acts: c.acts.map((a) => a.split('|')[0]) });
    await detTab(p, 'Xərclər'); show('C3 Xərclər rows', (await card(p)).rows.map((r) => r.split('|')[0]));
    await detTab(p, 'İş tarixçəsi');
  });
  await step('C4 Xərc yaz (aqreqat)', async () => {
    await p.locator('main button', { hasText: 'Xərc yaz' }).first().click(); await wait(p, 900);
    show('C4 view', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 4)));
    show('C4 drawer', await drawer(p));
    show('C4 drawer selects', await p.evaluate(() => [...document.querySelectorAll('select')].filter((s) => s.offsetParent).map((s) => `${s.value}|${s.selectedOptions[0]?.text}`)));
  });
  await p.context().close();
  // A fresh page: the expense drawer of C4 stays open over the page (Escape does not close it, tx0 D5).
  await step('C5 Bütün bağlar due + QA-SEZON', async () => {
    const q = await openAs(browser, width, LOGINS.sahib);
    q.setDefaultTimeout(8000);
    await nav(q, width, 'Texnika');
    await farm(q, width, 'Bütün bağlar'); await wait(q, 500); await tab(q, /^Özügedən ·/);
    for (const n of ['QA-Traktor', 'QA-S Traktor MTZ-1', 'QA-S Traktor MTZ-2', 'QA-S Yük maşını GAZ', 'QA-S Kombayn']) {
      await openByName(q, n);
      const c = await card(q); show(`C5 ${n}`, { due: c.due, grid: c.grid, kpis: c.kpis.map((k) => `${k.t} | val ${k.val} | sub ${k.sub} | bar ${k.bar}`) });
      await detTab(q, 'Dəyər'); show(`C5 ${n} Dəyər`, (await card(q)).rows.map((r) => r.split('|')[0]));
      await detTab(q, 'Xərclər'); show(`C5 ${n} Xərclər`, (await card(q)).rows.map((r) => r.split('|')[0]));
      await detTab(q, 'Baxım'); const b = (await card(q)).body; show(`C5 ${n} Baxım`, b.slice(b.indexOf('Xərc yaz') + 1));
      await detTab(q, 'İş tarixçəsi');
    }
    show('C5 docW', await q.evaluate(() => document.documentElement.scrollWidth));
    await q.context().close();
  });
  await step('R Mühasib card', async () => {
    const q = await openAs(browser, width, LOGINS.muhasib);
    q.setDefaultTimeout(8000);
    await nav(q, width, 'Texnika'); await rowClick(q, 0);
    const c = await card(q); show('R Mühasib', { acts: c.acts.map((a) => a.split('|')[0]), kpis: c.kpis.length });
    await q.locator('main button', { hasText: 'Xərc yaz' }).first().click(); await wait(q, 900);
    show('R Mühasib Xərc yaz', { main: await q.evaluate(() => document.querySelector('main')?.innerText.split('\n').slice(0, 3)), drawer: await drawer(q) });
    await q.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
