// Group LG slice LG1 inventory: the «Audit jurnalı» shell of the prototype, live (map `wiki/prototype/Audit Logic.md`
// §1, §2, §3 static parts, §4). Reads: the nav item (place, icon), the page head (title, sub, «İxrac» box and styles),
// the read-only banner, the filter bar's static parts (lock line, «Tarix:», dash, inputs' look, count chip, «× Təmizlə»
// look), the default window and count text, the empty state (block, icon, text, the head under it), the Tab order of
// the view, the bar's wrap at the width, and the Baxış (qa-baxis) head. Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/lg/lg1-audit-shell-proto.mjs [width] [part]
//   part: all (default) | sahib | baxis
import { chromium, LOGINS, openAs, show, wait, step, mainLines } from '../s3-au/au-lib.mjs';
import { nav } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

/** Computed styles and box of the elements the page function picks. */
const shell = (p) =>
  p.evaluate(() => {
    const css = (el, keys) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.left)},${Math.round(r.top)} | ${keys.map((k) => `${k}=${c[k]}`).join(' ')}`;
    };
    const view = [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Dəyişməz jurnal'));
    if (!view) return null;
    const bar = view.firstElementChild;
    const own = (re) => [...bar.querySelectorAll('span, div, button')].find((e) => re.test(e.innerText.trim()) && ![...e.children].some((c) => re.test(c.innerText.trim())));
    const lockIcon = bar.querySelector('[data-lucide="lock"]');
    const lockText = lockIcon?.parentElement;
    const inputs = [...bar.querySelectorAll('input')];
    // The title node: an element in main whose own text nodes read the title.
    const ownText = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    const h1 = [...document.querySelectorAll('main *')].find((e) => ownText(e) === 'Audit jurnalı');
    const sub = [...document.querySelectorAll('main div, main p, main span')].find((e) => e.innerText.trim() === 'Dəyişməz əməliyyat izi' && e.children.length === 0);
    const ixrac = [...document.querySelectorAll('main button')].find((b) => b.innerText.trim() === 'İxrac');
    const banner = [...document.querySelectorAll('main *')].some((e) => /YALNIZ BAXIR|yalnız baxır/i.test(e.innerText || '') && e.children.length === 0);
    const empty = [...view.querySelectorAll('div')].find((d) => d.innerText.trim() === 'Seçilmiş aralıqda qeyd yoxdur' && d.querySelector('[data-lucide]'));
    const emptyText = empty ? [...empty.querySelectorAll('div, span')].find((e) => e.innerText.trim() === 'Seçilmiş aralıqda qeyd yoxdur' && e.children.length === 0) : null;
    const emptyIcon = empty?.querySelector('[data-lucide]');
    const table = view.querySelector('table');
    return {
      head: { title: css(h1, ['fontSize', 'fontWeight', 'letterSpacing', 'color']), sub: css(sub, ['fontSize', 'color', 'marginTop']), ixrac: css(ixrac, ['backgroundColor', 'color', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'flexGrow']), ixracIcon: ixrac?.querySelector('[data-lucide]')?.getAttribute('data-lucide') ?? ixrac?.querySelector('svg')?.getAttribute('class'), banner },
      view: css(view, ['backgroundColor', 'border', 'borderRadius', 'overflow']),
      bar: css(bar, ['padding', 'borderBottom', 'display', 'alignItems', 'gap', 'fontSize', 'color', 'flexWrap']),
      lock: { icon: css(lockIcon, ['color', 'width']), text: css(lockText, ['fontSize', 'color', 'fontWeight']) },
      rightGroup: css(inputs[0]?.parentElement, ['marginLeft', 'display', 'gap', 'flexWrap']),
      search: css(inputs[0], ['border', 'borderRadius', 'padding', 'fontSize', 'width']),
      tarix: css(own(/^Tarix:$/), ['fontSize', 'color', 'fontWeight']),
      from: css(inputs[1], ['border', 'borderRadius', 'padding', 'fontSize']),
      dash: css(own(/^—$/), ['color', 'fontSize']),
      to: css(inputs[2], ['border', 'borderRadius', 'padding', 'fontSize']),
      count: css(bar.querySelector('span.tnum'), ['backgroundColor', 'color', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'fontVariantNumeric']),
      countText: bar.querySelector('span.tnum')?.innerText.trim(),
      clear: css(own(/Təmizlə/), ['border', 'backgroundColor', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'color', 'cursor']),
      empty: empty ? { block: css(empty, ['display', 'flexDirection', 'alignItems', 'gap', 'padding']), icon: `${emptyIcon.getAttribute('data-lucide')} ${css(emptyIcon, ['color'])}`, text: css(emptyText, ['fontSize', 'color', 'fontWeight']), tableAfter: !!table && empty.compareDocumentPosition(table) === Node.DOCUMENT_POSITION_FOLLOWING, headCells: table ? table.querySelectorAll('th').length : 0, bodyRows: table ? table.querySelectorAll('tbody tr').length : 0 } : null,
      docW: document.documentElement.scrollWidth,
    };
  });

/** Focusable elements of the page head + view in DOM order, and a live Tab walk from «İxrac». */
async function tabWalk(p, n = 14) {
  const out = [];
  await p.locator('main button', { hasText: 'İxrac' }).first().focus();
  for (let i = 0; i < n; i++) {
    out.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName.toLowerCase()}${a.type ? `[${a.type}]` : ''}:${(a.innerText || a.value || a.placeholder || a.title || '').trim().slice(0, 30)}`; }));
    await p.keyboard.press('Tab');
    await wait(p, 120);
  }
  return out;
}

const dates = (p) => p.locator('main input.agri-dinp[type="date"]');

try {
  if (part === 'all' || part === 'sahib') {
    const p = await openAs(browser, width, LOGINS.sahib);
    await step('N nav', async () => {
      // textContent: below 820 the menu is closed (hidden items have no innerText); it is not opened here.
      show('N nav items', await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((n) => `${n.textContent.trim()}|${n.querySelector('[data-lucide]')?.getAttribute('data-lucide') ?? ''}`)));
    });
    await nav(p, width, 'Audit jurnalı');
    await step('H head and bar (default window)', async () => {
      show('H main lines', await mainLines(p, 5));
      show('H shell', await shell(p));
      show('H dates', await dates(p).evaluateAll((els) => els.map((e) => e.value)));
    });
    await step('T tab walk', async () => { show('T tab order from İxrac', await tabWalk(p)); });
    await step('E empty (range with no rows)', async () => {
      await dates(p).nth(0).fill('2020-01-01'); await dates(p).nth(1).fill('2020-01-31'); await wait(p, 600);
      const s = await shell(p);
      show('E empty', { count: s.countText, empty: s.empty, clear: s.clear });
    });
    await step('E empty search', async () => {
      await dates(p).nth(0).fill('2026-01-01'); await dates(p).nth(1).fill('2026-12-03'); await wait(p, 400);
      await p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…').fill('zzz-yoxdur'); await wait(p, 600);
      const s = await shell(p);
      show('E empty by search', { count: s.countText, emptyText: s.empty?.text ?? null });
      await p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…').fill(''); await wait(p, 400);
    });
    await step('C count with more rows', async () => {
      const s = await shell(p);
      show('C count wide range', s.countText);
    });
    await p.context().close();
  }

  if (part === 'all' || part === 'baxis') {
    await step('B qa-baxis', async () => {
      const q = await openAs(browser, width, LOGINS.qaBaxis);
      await nav(q, width, 'Audit jurnalı');
      show('B baxis main lines', await mainLines(q, 5));
      const s = await shell(q);
      show('B baxis head', s && { head: s.head, count: s.countText });
      await q.context().close();
    });
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
