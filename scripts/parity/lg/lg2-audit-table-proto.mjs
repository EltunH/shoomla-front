// Group LG slice LG2 inventory: the «Audit jurnalı» table of the prototype, live (map `wiki/prototype/Audit Logic.md`
// §5). Reads: the scroller (flip, overflow), the table (layout, min-width), each head cell (box, styles, cursor,
// user-select, sticky), a row (border, cursor, hover), each cell's styles (avatar, name, when, module, badge, diff,
// «Bax» cell and button), the badge colours per action class, the initials of one- and two-word names, the title
// attributes, a row click vs a «Bax» click (one modal), a double click, a head click by keyboard (focusable or not),
// the sort arrows and the 390 scroll box (scrollbar on top, sticky «Bax»). Writes stay in the throw-away context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/lg/lg2-audit-table-proto.mjs [width]
import { chromium, LOGINS, openAs, show, wait, step, dialog } from '../s3-au/au-lib.mjs';
import { nav } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const SEARCH = 'jurnalda axtar — kim / modul / dəyişiklik…';

/** The table: scroller, head cells and the first `n` rows with each cell's styles. */
const table = (p, n = 1) =>
  p.evaluate((n) => {
    const css = (el, keys) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.left)} | ${keys.map((k) => `${k}=${c[k]}`).join(' ')}`;
    };
    const view = [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Dəyişməz jurnal'));
    const t = view.querySelector('table');
    const box = t.parentElement;
    const th = [...t.querySelectorAll('th')];
    const trs = [...t.querySelectorAll('tbody tr')].slice(0, n);
    return {
      scroller: css(box, ['overflowX', 'transform']) + ` scrollW=${box.scrollWidth}`,
      table: css(t, ['tableLayout', 'minWidth', 'borderCollapse', 'transform']),
      headRow: css(t.querySelector('thead tr'), ['backgroundColor']),
      heads: th.map((h) => `${h.innerText.trim()} ${css(h, ['padding', 'fontSize', 'fontWeight', 'letterSpacing', 'textTransform', 'color', 'whiteSpace', 'cursor', 'userSelect', 'textAlign', 'position', 'right', 'backgroundColor'])} tabIndex=${h.tabIndex}`),
      rows: trs.map((tr) => {
        const td = [...tr.children];
        // The elements of the Kim cell that hold text themselves: the avatar's initials first, then the name.
        const ownText = (e) => [...e.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join('').trim();
        const [av, name] = [...td[0].querySelectorAll('*')].filter((e) => ownText(e));
        const badge = td[3]?.querySelector('span');
        const btn = td[5]?.querySelector('button');
        return {
          tr: css(tr, ['borderTop', 'cursor', 'backgroundColor']) + ` class=${tr.className}`,
          kimTd: css(td[0], ['padding']),
          avatar: `${av?.innerText.trim()} ${css(av, ['borderRadius', 'backgroundColor', 'color', 'fontSize', 'fontWeight', 'flexShrink'])}`,
          name: `${name?.innerText.trim()} title=${name?.title || name?.parentElement?.title || ''} ${css(name, ['fontSize', 'fontWeight', 'color', 'textOverflow', 'overflow', 'whiteSpace'])}`,
          when: css(td[1], ['fontSize', 'color', 'whiteSpace', 'fontVariantNumeric', 'padding']),
          module: `${td[2].innerText.trim()} title=${td[2].title || td[2].firstElementChild?.title || ''} ${css(td[2], ['fontSize', 'color', 'textOverflow', 'overflow', 'whiteSpace'])}`,
          opTd: css(td[3], ['textAlign']),
          badge: `${badge?.innerText.trim()} ${css(badge, ['padding', 'borderRadius', 'fontSize', 'fontWeight', 'backgroundColor', 'color'])}`,
          diff: `title=${td[4].title || td[4].firstElementChild?.title || ''} ${css(td[4], ['fontSize', 'color', 'textOverflow', 'overflow', 'whiteSpace', 'fontVariantNumeric'])}`,
          baxTd: css(td[5], ['position', 'right', 'backgroundColor', 'borderLeft', 'padding', 'textAlign']),
          baxBtn: `title=${btn?.title} icon=${btn?.querySelector('[data-lucide]')?.getAttribute('data-lucide')} ${css(btn, ['border', 'backgroundColor', 'borderRadius', 'color', 'cursor'])} iconColor=${btn?.querySelector('svg') ? getComputedStyle(btn.querySelector('svg')).color : ''}`,
        };
      }),
      docW: document.documentElement.scrollWidth,
    };
  }, n);

/** Number of open detail overlays. */
const overlays = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => { const c = getComputedStyle(d); return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.5)'; }).length);
const closeX = async (p) => { await p.locator('button:visible:has([data-lucide="x"])').last().click(); await wait(p, 300); };
const search = async (p, q) => { await p.getByPlaceholder(SEARCH).fill(q); await wait(p, 500); };

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await nav(p, width, 'Audit jurnalı');
  await p.locator('main input.agri-dinp[type="date"]').nth(0).fill('2026-01-01'); await wait(p, 600);

  await step('T table and first row', async () => { show('T table', await table(p, 2)); });

  await step('B badge classes', async () => {
    for (const q of ['ləğv edildi', 'silindi', 'təsdiqləndi', 'qaralama', 'rədd edildi', 'giriş cəhdi', 'yaradıldı', 'ləğv']) {
      await search(p, q);
      const r = await p.evaluate((q) => {
        const spans = [...document.querySelectorAll('main tbody tr td:nth-child(4) span')];
        // The exact action first (the colour rule compares the whole text), else any that contains it.
        const span = spans.find((s) => s.innerText.trim() === q) ?? spans.find((s) => s.innerText.trim().includes(q)) ?? spans[0];
        if (!span) return 'no row';
        const c = getComputedStyle(span);
        return `${span.innerText.trim()}|${c.backgroundColor}|${c.color}`;
      }, q);
      show(`B «${q}»`, r);
    }
    await search(p, '');
  });

  await step('I initials', async () => {
    for (const q of ['QS-022', 'resadd','QA-S Aqronom', 'Elçin Şəfa', 'Tural Babayev']) {
      await search(p, q);
      const r = await p.evaluate(() => { const td = document.querySelector('main tbody tr td'); return td ? td.innerText.trim().replace(/\n/g, ' / ') : 'no row'; });
      show(`I «${q}»`, r);
    }
    await search(p, '');
  });

  await step('L long diff title', async () => {
    await search(p, 'ÖD-066');
    show('L long diff', await p.evaluate(() => { const td = document.querySelector('main tbody tr td:nth-child(5)'); const el = td?.querySelector('[title]') ?? td; return td ? { text: td.innerText.trim().slice(0, 60), title: (el.title || '').slice(0, 200), clipped: el.scrollWidth > el.clientWidth } : 'no row'; }));
    await search(p, '');
  });

  await step('H hover', async () => {
    const tr = p.locator('main tbody tr').first();
    await tr.hover(); await wait(p, 300);
    show('H hover bg', await tr.evaluate((e) => getComputedStyle(e).backgroundColor));
    await p.mouse.move(5, 5); await wait(p, 200);
  });

  await step('C clicks', async () => {
    await p.locator('main tbody tr').first().locator('td').nth(2).click(); await wait(p, 400);
    show('C row click overlays', await overlays(p));
    show('C row click modal head', (await dialog(p))?.text.slice(0, 4));
    await closeX(p);
    await p.locator('main tbody tr').first().locator('button[title="Ətraflı bax"]').click(); await wait(p, 400);
    show('C Bax click overlays', await overlays(p));
    await closeX(p);
    await p.locator('main tbody tr').first().locator('td').nth(2).dblclick(); await wait(p, 400);
    show('C double click overlays', await overlays(p));
    await closeX(p);
    show('C after close overlays', await overlays(p));
  });

  await step('K keyboard', async () => {
    // A head and a row by keyboard: is either focusable, does Enter sort or open?
    await p.getByPlaceholder(SEARCH).focus();
    const seen = [];
    for (let i = 0; i < 16; i++) {
      await p.keyboard.press('Tab'); await wait(p, 80);
      seen.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName.toLowerCase()}:${(a.innerText || a.value || a.title || '').trim().slice(0, 20)}`; }));
    }
    show('K tab after search', seen);
    // The «Bax» button by keyboard: Enter, then Space.
    await p.locator('main tbody tr').first().locator('button[title="Ətraflı bax"]').focus();
    await p.keyboard.press('Enter'); await wait(p, 400);
    show('K Bax Enter overlays', await overlays(p));
    if (await overlays(p)) await closeX(p);
    await p.locator('main tbody tr').first().locator('button[title="Ətraflı bax"]').focus();
    await p.keyboard.press(' '); await wait(p, 400);
    show('K Bax Space overlays', await overlays(p));
    if (await overlays(p)) await closeX(p);
    show('K focus after × close', await p.evaluate(() => { const a = document.activeElement; return `${a.tagName.toLowerCase()}:${(a.innerText || a.title || '').trim().slice(0, 20)}`; }));
  });

  await step('S sort arrows', async () => {
    const heads = () => p.evaluate(() => [...document.querySelectorAll('main th')].map((h) => h.innerText.trim()));
    await p.locator('main th', { hasText: 'Nə vaxt' }).first().click(); await wait(p, 400);
    show('S Nə vaxt 1', await heads());
    await p.locator('main th', { hasText: 'Köhnə' }).first().click(); await wait(p, 400);
    show('S click «Köhnə → Yeni» (not sortable)', await heads());
    await p.locator('main th', { hasText: 'Bax' }).first().click(); await wait(p, 400);
    show('S click «Bax» head', await heads());
    await search(p, 'Elçin'); await wait(p, 300);
    show('S after a search (sort kept?)', await heads());
    await p.locator('main button', { hasText: 'Təmizlə' }).click(); await wait(p, 400);
    show('S after Təmizlə (sort kept?)', await heads());
  });

  await step('W phone scroll', async () => {
    await p.locator('main input.agri-dinp[type="date"]').nth(0).fill('2026-01-01'); await wait(p, 500);
    const geo = () => p.evaluate(() => {
      const t = [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Dəyişməz jurnal')).querySelector('table');
      const box = t.parentElement;
      const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.left)}..${Math.round(b.right)}`; };
      const tr = t.querySelector('tbody tr');
      return { box: r(box), table: r(t), row: r(tr), cells: [...tr.children].map(r), headCells: [...t.querySelectorAll('th')].map(r), scrollW: box.scrollWidth, clientW: box.clientWidth, scrollLeft: box.scrollLeft, docW: document.documentElement.scrollWidth, hScrollbarH: box.offsetHeight - box.clientHeight };
    });
    show('W before scroll', await geo());
    await p.evaluate(() => { [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Dəyişməz jurnal')).querySelector('table').parentElement.scrollLeft = 200; });
    await wait(p, 400);
    show('W after scrollLeft 200', await geo());
  });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
