// Group TX slice TX1 (inventory): the «Texnika» page shell of the prototype, live: nav, shell head, read-only banner,
// the tab chips and add button styles, the machine list box / row head / figures, the footer, the empty orchard box,
// the empty tab box (reached by deleting the only aqreqat of Quba Bağı in the throw-away context), card toggling, the
// Tab order, «Bütün bağlar» due chip, the read-only roles. Map: `wiki/prototype/Machinery Logic.md` §1, §4, §5, §10.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx1-machinery-shell-proto.mjs [width]
import { LOGINS, openAs, nav, farm, show, wait } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
// env TX_ONLY=<regex>: runs only the steps whose tag matches (re-runs of one step).
const step = async (tag, fn) => { if (process.env.TX_ONLY && !new RegExp(process.env.TX_ONLY).test(tag)) return; try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** Styles and boxes of the view's parts (P:2521-2599). */
const shell = (p) =>
  p.evaluate(() => {
    const cs = (e, k = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'padding', 'borderRadius', 'border', 'gap', 'marginBottom', 'minHeight']) => (e ? Object.fromEntries(k.map((x) => [x, getComputedStyle(e)[x]])) : null);
    const bx = (e) => (e ? `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}@${Math.round(e.getBoundingClientRect().x)},${Math.round(e.getBoundingClientRect().y)}` : null);
    const v = [...document.querySelectorAll('main div.agri-view')].find((x) => /Özügedən · \d/.test(x.innerText));
    if (!v) return null;
    const head = v.firstElementChild;
    const group = head.firstElementChild;
    const add = head.querySelector(':scope > button');
    const listBox = [...v.children].find((d) => d.tagName === 'DIV' && getComputedStyle(d).overflow === 'hidden' && d !== head);
    const rowHead = [...v.querySelectorAll('div')].find((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer');
    const tile = rowHead?.firstElementChild;
    const name = rowHead?.querySelector('span[style*="font-size: 14px"]');
    const chip = rowHead && [...rowHead.querySelectorAll('span')].find((s) => /baxım vaxtı/.test(s.innerText));
    const sub = name?.parentElement?.nextElementSibling;
    const figs = rowHead ? [...rowHead.querySelectorAll('div[style*="min-width: 92px"]')] : [];
    const chevron = rowHead?.querySelector('svg.lucide-chevron-down');
    const footer = [...v.querySelectorAll('div')].filter((d) => /^Motor-saat iş qeydlərindən/.test(d.innerText.trim())).at(-1);
    const dashed = [...v.querySelectorAll('div')].filter((d) => getComputedStyle(d).borderStyle === 'dashed');
    const header = document.querySelector('header');
    const banner = [...document.querySelectorAll('main div')].find((d) => /^Bu modulda rolunuz yalnız baxışdır/.test(d.innerText.trim()) && d.children.length <= 3);
    return {
      shellHeader: header ? header.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 8) : null,
      big: [...document.querySelectorAll('header *, main > *')].filter((e) => getComputedStyle(e).fontSize === '22px' && e.children.length === 0).map((e) => `${e.tagName}|${e.innerText}|${bx(e)}`),
      banner: banner ? { text: banner.innerText.trim(), box: bx(banner), st: cs(banner, ['fontSize', 'color', 'backgroundColor', 'border', 'borderRadius', 'padding', 'margin', 'gap']), icon: banner.querySelector('svg')?.getAttribute('class') } : null,
      head: { box: bx(head), st: cs(head, ['display', 'justifyContent', 'gap', 'flexWrap', 'marginBottom']) },
      group: { box: bx(group), st: cs(group, ['border', 'borderRadius', 'overflow', 'backgroundColor']) },
      chips: [...group.querySelectorAll('button')].map((b) => ({ t: b.innerText.trim(), box: bx(b), st: cs(b, ['padding', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'border', 'cursor']) })),
      add: add ? { t: add.innerText.trim(), box: bx(add), st: cs(add, ['padding', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderRadius', 'minHeight', 'gap']), icon: `${add.querySelector('svg')?.getAttribute('class')}|${add.querySelector('svg')?.getBoundingClientRect().width}` } : null,
      listBox: listBox ? { box: bx(listBox), st: cs(listBox, ['backgroundColor', 'border', 'borderRadius', 'overflow']), rows: listBox.children.length } : null,
      rowHead: rowHead ? { box: bx(rowHead), st: cs(rowHead, ['display', 'gap', 'flexWrap', 'padding', 'minHeight', 'cursor']), rowBorder: getComputedStyle(rowHead.parentElement).borderTop } : null,
      tile: tile ? { box: bx(tile), st: cs(tile, ['backgroundColor', 'borderRadius']), icon: `${tile.querySelector('svg')?.getAttribute('class')}|${tile.querySelector('svg')?.getBoundingClientRect().width}|${getComputedStyle(tile.querySelector('svg')).color}` } : null,
      name: name ? { t: name.innerText, st: cs(name, ['fontSize', 'fontWeight', 'color']) } : null,
      chip: chip ? { t: chip.innerText.trim(), box: bx(chip), st: cs(chip, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'border', 'borderRadius', 'padding']), icon: chip.querySelector('svg')?.getAttribute('class') } : null,
      sub: sub ? { t: sub.innerText, st: cs(sub, ['fontSize', 'color', 'marginTop']) } : null,
      figs: figs.map((f) => ({ t: f.innerText.replace(/\n/g, ' / '), box: bx(f), lbl: cs(f.firstElementChild, ['fontSize', 'fontWeight', 'color']), val: cs(f.lastElementChild, ['fontSize', 'fontWeight', 'color', 'fontVariantNumeric']) })),
      chevron: chevron ? `${Math.round(chevron.getBoundingClientRect().width)}|${getComputedStyle(chevron).color}|${getComputedStyle(chevron).transform}` : null,
      footer: footer ? { box: bx(footer), st: cs(footer, ['display', 'gap', 'marginTop', 'fontSize', 'color', 'lineHeight']), icon: `${footer.querySelector('svg')?.getAttribute('class')}|${footer.querySelector('svg')?.getBoundingClientRect().width}` } : null,
      dashed: dashed.map((d) => ({ lines: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean), box: bx(d), st: cs(d, ['backgroundColor', 'border', 'borderRadius', 'padding', 'textAlign', 'fontSize', 'color']), kids: [...d.children].map((k) => `${k.tagName}|${getComputedStyle(k).fontSize}|${getComputedStyle(k).fontWeight}|${getComputedStyle(k).color}|mt ${getComputedStyle(k).marginTop}|${k.tagName === 'BUTTON' ? `${getComputedStyle(k).padding}|${getComputedStyle(k).backgroundColor}|r ${getComputedStyle(k).borderRadius}` : ''}`) })),
      panels: [...v.querySelectorAll('div')].filter((d) => d.style.padding === '0px 16px 16px').length,
      widths: { view: Math.round(v.getBoundingClientRect().width), docW: document.documentElement.scrollWidth },
    };
  });

const rowClick = async (p, i) => {
  await p.evaluate((i) => { const h = [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent); h.forEach((d, j) => d.toggleAttribute('data-tx-head', j === i)); }, i);
  await p.locator('[data-tx-head]').click(); await wait(p, 500);
};
const openHeads = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '0px 16px 16px' && d.offsetParent).map((d) => d.previousElementSibling.innerText.split('\n')[0]));
const tab = async (p, re) => { await p.locator('main button', { hasText: re }).first().click(); await wait(p, 500); };
/** Tab walk from the top of main: the focused element's text, up to n stops. */
const tabWalk = async (p, n = 10) => {
  await p.evaluate(() => { document.activeElement?.blur(); const m = document.querySelector('main'); m.setAttribute('tabindex', '-1'); m.focus(); });
  const out = [];
  for (let i = 0; i < n; i++) { await p.keyboard.press('Tab'); out.push(await p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName}|${(a.innerText || a.placeholder || a.getAttribute('aria-label') || '').trim().slice(0, 30)}|${a.closest('main') ? 'main' : 'out'}` : null; })); }
  return out;
};

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await step('N nav', async () => {
    if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
    show('N nav items', await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((n, i) => `${i + 1} ${n.innerText.trim()} ${n.querySelector('svg')?.getAttribute('class') ?? ''}`)));
  });
  // Below 820 the phone menu is still open from the N step (Escape does not close it): click the item directly.
  if (width < 820) { await p.locator('.agri-nav', { hasText: 'Texnika' }).click(); await wait(p, 900); } else await nav(p, width, 'Texnika');
  await step('S1 Quba Özügedən', async () => show('S1 shell', await shell(p)));
  await step('S2 toggles', async () => {
    await rowClick(p, 0); show('S2 open row 0', await openHeads(p));
    await rowClick(p, 1); show('S2 open row 1 (row 0 closes?)', await openHeads(p));
    await tab(p, /^Aqreqat ·/); await tab(p, /^Özügedən ·/); show('S2 after tab switch', await openHeads(p));
    await rowClick(p, 0); await p.keyboard.press('Escape'); await wait(p, 300); show('S2 after Escape', await openHeads(p));
    await p.mouse.click(width - 5, 880); await wait(p, 300); show('S2 after outside click', await openHeads(p));
    await rowClick(p, 0); show('S2 after second click', await openHeads(p));
    await rowClick(p, 0); await rowClick(p, 0); show('S2 double toggle', await openHeads(p));
  });
  await step('T Tab walk Quba', async () => show('T Quba', await tabWalk(p, 9)));
  await step('T Enter on focused row head', async () => {
    await p.evaluate(() => { const m = document.querySelector('main'); m.focus(); });
    show('T row head tabindex', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer').map((d) => `${d.tabIndex}|${d.getAttribute('role')}`)));
  });
  await step('S3 Aqreqat', async () => { await tab(p, /^Aqreqat ·/); const s = await shell(p); show('S3 Aqreqat', { add: s.add, figs: s.figs, sub: s.sub }); });
  await step('S4 Bütün bağlar', async () => {
    await farm(p, width, 'Bütün bağlar'); await wait(p, 500); await tab(p, /^Özügedən ·/);
    const s = await shell(p);
    show('S4 all', { chips: s.chips.map((c) => c.t), add: s.add?.t, rows: s.listBox?.rows });
    show('S4 due row', await p.evaluate(() => { const h = [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer').find((d) => /baxım vaxtı/.test(d.innerText)); if (!h) return null; const c = [...h.querySelectorAll('span')].find((s) => /^baxım vaxtı$/.test(s.innerText.trim())); const n = [...h.querySelectorAll('div.tnum')][1]; const cs = getComputedStyle(c); return { chip: `${cs.fontSize}|${cs.fontWeight}|${cs.color}|${cs.backgroundColor}|${cs.border}|r ${cs.borderRadius}|pad ${cs.padding}|${c.querySelector('svg')?.getAttribute('class')} ${c.querySelector('svg')?.getBoundingClientRect().width}`, next: `${n.innerText}|${getComputedStyle(n).color}|${getComputedStyle(n).fontSize}|${getComputedStyle(n).fontWeight}` }; }));
  });
  await step('S5 Test (empty orchard)', async () => {
    await farm(p, width, 'Test'); await wait(p, 500); await tab(p, /^Özügedən ·/);
    const s = await shell(p); show('S5 empty', { add: s.add, dashed: s.dashed, listBox: s.listBox, footer: s.footer, widths: s.widths });
    show('T Test', await tabWalk(p, 4));
  });
  await step('S6 empty tab (delete the only aqreqat of Quba)', async () => {
    if (!process.env.TX_ONLY) { await farm(p, width, 'Quba Bağı'); await wait(p, 500); }
    await tab(p, /^Aqreqat ·/);
    show('S6 before', (await shell(p)).chips.map((c) => c.t));
    await rowClick(p, 0);
    await p.locator('main button', { hasText: 'Texnikanı sil' }).first().click(); await wait(p, 400);
    await p.locator('.agri-modal-card button', { hasText: /^Sil$/ }).last().click(); await wait(p, 700);
    const s = await shell(p); show('S6 empty tab', { chips: s.chips.map((c) => c.t), add: s.add, dashed: s.dashed, listBox: s.listBox, footer: s.footer?.box });
  });
  await p.context().close();

  for (const [who, email] of [['Mühasib test', LOGINS.muhasib], ['qa-baxis', LOGINS.qaBaxis]]) {
    await step(`R ${who}`, async () => {
      const q = await openAs(browser, width, email);
      q.setDefaultTimeout(8000);
      await nav(q, width, 'Texnika');
      const s = await shell(q);
      show(`R ${who}`, { banner: s.banner, big: s.big, add: s.add, chips: s.chips.map((c) => c.t), rows: s.listBox?.rows, head: s.head.box });
      if (who === 'Mühasib test') { await farm(q, width, 'Test'); await wait(q, 500); const e = await shell(q); show(`R ${who} Test`, { banner: !!e.banner, dashed: e.dashed.map((d) => d.lines) }); }
      await q.context().close();
    });
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
