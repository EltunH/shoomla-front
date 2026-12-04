// Group TX slice TX6 (inventory): the «Yanacaq» tab layout of the prototype, live, beyond the map run tx0 V4 / F7:
// action row, tank card (tile, sub, balance, value, fill bar, low box, batch box, pencil / ×), the kənar block, the YN
// journal (head, row, kind chips, detail text), the footer, the no-tank box, every detail dialog of Quba, «Bütün bağlar»
// and QA-SEZON, the Tab order. Read only. Map: `wiki/prototype/Machinery Fuel Logic.md` §3, §12, §13.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx6-fuel-layout-proto.mjs [width]
//   env TX_ONLY=<regex>: only the steps whose tag matches.
import { LOGINS, openAs, nav, farm, show, wait, mainLines, modal } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { step, tab, btn, fields, look, tabWalk, closeAll } from './tx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);

/** Styles of the fuel tab's parts (markup P:2600-2670). */
const layout = (p) => p.evaluate(() => {
  const m = document.querySelector('main');
  const cs = (e, k) => (e ? k.map((x) => `${x} ${getComputedStyle(e)[x]}`).join('; ') : null);
  const bx = (e) => (e ? `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}@${Math.round(e.getBoundingClientRect().x)},${Math.round(e.getBoundingClientRect().y)}` : null);
  const leaf = (re) => [...m.querySelectorAll('div, span, button')].find((d) => d.offsetParent && re.test((d.innerText || '').trim()) && ![...d.children].some((c) => re.test((c.innerText || '').trim())));
  const actions = [...m.querySelectorAll('button')].filter((b) => /^(Alış \(mədaxil\)|Verilmə|Sayım|Çən|\+ Çən yarat)$/.test(b.innerText.trim()));
  const tankCards = [...m.querySelectorAll('div')].filter((d) => d.querySelector(':scope > div button[title="Sil"], :scope button[title="Sil"]') && d.style.borderRadius === '14px');
  const card = tankCards[0];
  const bar = card && [...card.querySelectorAll('div')].find((d) => d.style.height === '8px');
  const rows = [...m.querySelectorAll('div.agri-row[title="Detala bax"]')];
  const chip = (re) => { const c = rows.map((r) => [...r.querySelectorAll('span, div')].find((s) => re.test(s.innerText.trim()) && s.children.length === 0)).find(Boolean); return c ? `${c.innerText}|${cs(c, ['backgroundColor', 'color', 'fontSize', 'fontWeight', 'padding', 'borderRadius'])}` : null; };
  return {
    actions: actions.map((b) => `${b.innerText.trim()}|${bx(b)}|${cs(b, ['backgroundColor', 'color', 'border', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'marginLeft'])}|${b.querySelector('svg')?.getAttribute('class')}`),
    actionRow: actions[0] ? cs(actions[0].parentElement, ['display', 'gap', 'flexWrap', 'marginBottom']) : null,
    grid: card ? cs(card.parentElement, ['display', 'gridTemplateColumns', 'gap']) : null,
    tankCards: tankCards.map((c) => `${bx(c)}|${c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' / ')}`),
    card: card ? cs(card, ['backgroundColor', 'border', 'borderRadius', 'padding', 'gap']) : null,
    tile: card ? (() => { const t = card.querySelector('svg')?.parentElement; return t ? `${bx(t)}|${cs(t, ['backgroundColor', 'borderRadius'])}|${getComputedStyle(t.querySelector('svg')).color}` : null; })() : null,
    name: card ? (() => { const d = leaf(/^Əsas çən$|^QA-S Əsas çən$/); return d ? cs(d, ['fontSize', 'fontWeight', 'color']) : null; })() : null,
    sub: (() => { const d = leaf(/· tutum /); return d ? `${d.innerText}|${cs(d, ['fontSize', 'color'])}` : null; })(),
    iconBtns: card ? [...card.querySelectorAll('button[title]')].map((b) => `${b.title}|${bx(b)}|${cs(b, ['color', 'backgroundColor', 'border', 'borderRadius'])}`) : null,
    balance: (() => { const d = leaf(/^\d[\d ]*(,\d+)? L$/); return d ? `${d.innerText}|${cs(d, ['fontSize', 'fontWeight', 'color'])}` : null; })(),
    value: (() => { const d = leaf(/^dəyəri /); return d ? `${d.innerText}|${cs(d, ['fontSize', 'fontWeight', 'color'])}` : null; })(),
    bar: bar ? `${bx(bar)}|${cs(bar, ['backgroundColor', 'borderRadius'])}|fill ${bar.firstElementChild ? `${bar.firstElementChild.style.width} ${getComputedStyle(bar.firstElementChild).backgroundColor}` : 'none'}` : null,
    low: (() => { const d = leaf(/^MİNİMUM HƏDDƏN/); const box = d?.parentElement; return d ? `${cs(box, ['backgroundColor', 'border', 'borderRadius', 'padding'])}|${cs(d, ['fontSize', 'fontWeight', 'color'])}` : null; })(),
    batches: (() => { const d = leaf(/^PARTİYA BÖLGÜSÜ/); return d ? `${cs(d.parentElement, ['backgroundColor', 'borderRadius', 'padding'])}|head ${cs(d, ['fontSize', 'fontWeight', 'color'])}|line ${cs(leaf(/ L × .* ₼\/L — /), ['fontSize', 'color'])}` : null; })(),
    kenar: (() => { const h = leaf(/^Kənarda olan yanacaq — litr-borc$/); if (!h) return null; const b = [...m.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qayıdış yaz'); const foot = leaf(/^Kənara verilən yanacaq/); return { head: cs(h, ['fontSize', 'fontWeight', 'color']), box: cs(h.closest('div[style*="border"]') ?? h.parentElement.parentElement, ['backgroundColor', 'border', 'borderRadius', 'padding']), button: b ? `${bx(b)}|${cs(b, ['backgroundColor', 'border', 'padding', 'fontSize', 'fontWeight', 'borderRadius'])}` : null, row: b ? b.parentElement.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' / ') : null, foot: foot ? cs(foot, ['fontSize', 'color']) : null }; })(),
    journalHead: (() => { const d = leaf(/^YN jurnalı$/); const s = leaf(/^son 60 qeyd$/); return d ? `${cs(d, ['fontSize', 'fontWeight', 'color'])}|${cs(d.parentElement, ['backgroundColor', 'padding'])}|sub ${cs(s, ['fontSize', 'color'])}` : null; })(),
    journalRows: rows.length,
    row0: rows[0] ? `${bx(rows[0])}|${cs(rows[0], ['padding', 'gap', 'cursor', 'borderTop', 'flexWrap'])}|${rows[0].innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' / ')}|tabindex ${rows[0].tabIndex}` : null,
    rowNo: rows[0] ? (() => { const d = rows[0].firstElementChild; return `${d.innerText}|${cs(d, ['fontSize', 'fontWeight', 'width', 'color'])}`; })() : null,
    rowDetail: rows[0] ? (() => { const d = rows[0].lastElementChild; return `${cs(d, ['fontSize', 'color'])}`; })() : null,
    shortCount: (() => { const s = [...m.querySelectorAll('div.agri-row span, div.agri-row b')].find((x) => /fərq -/.test(x.innerText) || getComputedStyle(x).color === 'rgb(180, 83, 9)'); return s ? `${s.innerText}|${cs(s, ['color', 'fontWeight'])}` : null; })(),
    chips: [/^Alış$/, /^Verilmə$/, /^Qayıdış$/, /^Sayım$/].map(chip),
    footer: (() => { const d = leaf(/^Alışda pul kassadan çıxır/); return d ? `${bx(d)}|${cs(d, ['fontSize', 'color'])}|${cs(d.parentElement, ['display', 'gap', 'marginTop'])}` : null; })(),
    noTank: (() => { const d = leaf(/^Bu bağda yanacaq çəni yoxdur$/); if (!d) return null; const box = d.parentElement; const b = [...box.querySelectorAll('button')][0]; return { box: `${bx(box)}|${cs(box, ['border', 'borderRadius', 'padding', 'backgroundColor', 'textAlign'])}`, icon: (() => { const s = box.querySelector('svg'); return s ? `${s.getAttribute('class')} ${s.getAttribute('width')} ${getComputedStyle(s).color}` : null; })(), title: cs(d, ['fontSize', 'fontWeight', 'color']), text: (() => { const t = leaf(/^Çən yaradın/); return t ? `${t.innerText}|${cs(t, ['fontSize', 'color'])}` : null; })(), button: b ? `${b.innerText.trim()}|${bx(b)}|${cs(b, ['backgroundColor', 'color', 'padding', 'fontSize', 'fontWeight', 'borderRadius'])}` : null }; })(),
    widths: { docW: document.documentElement.scrollWidth, winW: window.innerWidth },
  };
});

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await tab(p, /^Yanacaq$/);
  await step('L1 Quba layout', async () => { show('L1 layout', await layout(p)); }, p);
  await step('L2 Tab walk', async () => { await p.locator('main button', { hasText: /^Yanacaq$/ }).first().focus(); show('L2 Tab walk', await tabWalk(p, 9)); }, p);
  await step('L3 every Quba detail', async () => {
    const n = await p.locator('main div.agri-row[title="Detala bax"]').count();
    for (let i = 0; i < n; i++) {
      await p.locator('main div.agri-row[title="Detala bax"]').nth(i).click(); await wait(p, 250);
      const m = await modal(p); show(`L3 detail ${i}`, m ? `${m.box} | ${m.text.join(' | ')}` : null);
      if (i === 0) show('L3 detail look', await look(p, ['^Əməliyyat$']));
      await btn(p, 'Bağla').click(); await wait(p, 150);
    }
  }, p);
  for (const f of ['Test', 'Bütün bağlar', 'QA-SEZON']) {
    await step(`L4 ${f}`, async () => {
      await farm(p, width, f); await wait(p, 500);
      if (!(await p.locator('main button', { hasText: /^Yanacaq$/ }).count())) await nav(p, width, 'Texnika');
      await tab(p, /^Yanacaq$/);
      const l = await layout(p);
      show(`L4 ${f} layout`, { actions: l.actions.map((a) => a.split('|')[0]), tankCards: l.tankCards, kenar: l.kenar?.row, journalRows: l.journalRows, noTank: l.noTank, widths: l.widths });
      show(`L4 ${f} lines`, (await mainLines(p, 60)).slice(0, 40));
      if (f !== 'Test') {
        await p.locator('main button', { hasText: /^Alış \(mədaxil\)$/ }).first().click(); await wait(p, 300);
        show(`L4 ${f} purchase tank select`, (await fields(p)).controls[0]); await closeAll(p);
      } else {
        await p.locator('main button', { hasText: /Çən yarat/ }).first().click(); await wait(p, 300);
        show('L4 Test «+ Çən yarat» opens', (await fields(p))?.controls); await closeAll(p);
      }
    }, p);
  }
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
