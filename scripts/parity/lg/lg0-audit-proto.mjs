// Group LG step LG0: the «Audit jurnalı» screen of the prototype, live, for the map `wiki/prototype/Audit Logic.md`
// (markup P:2845-2891, detail modal P:446-484, logic P:10122-10182, bindings P:17143-17152). Reads: the page head and
// its «İxrac», the filter bar (search, date range, count, «Təmizlə»), the default window, the empty state, the reversed
// range, the table head and rows, each sort, paging («Daha … göstər»), the search, the detail modal (rows, parts,
// Escape, outside click, ×), the export drawer, orchards, each role, and the layout widths. Writes stay in the
// throw-away browser context (sign-in itself writes a «Giriş · giriş etdi» row there).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/lg/lg0-audit-proto.mjs [width] [part]
//   part: all (default) | sahib (the Sahib read, filters, sort, paging, modal, export, orchards) | roles
import { chromium, LOGINS, openAs, show, wait, step, mainLines, toasts, dialog, closeDialog } from '../s3-au/au-lib.mjs';
import { nav, farm } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

/** The audit view: filter bar, count, empty state, head, the first `n` rows, the «more» button, widths. */
const read = (p, n = 5) =>
  p.evaluate((n) => {
    const view = [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Dəyişməz jurnal'));
    if (!view) return null;
    const cs = (el) => getComputedStyle(el);
    const bar = view.firstElementChild;
    const spans = [...bar.querySelectorAll('span')];
    const count = spans.find((s) => s.classList.contains('tnum'));
    const bad = spans.find((s) => s.innerText.includes('Aralıq tərsdir'));
    const table = view.querySelector('table');
    const trs = [...table.querySelectorAll('tbody tr')];
    const more = [...view.querySelectorAll('button')].find((b) => /^Daha /.test(b.innerText.trim()));
    return {
      bar: bar.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...bar.querySelectorAll('input')].map((i) => `${i.type}=${i.value}|ph=${i.placeholder}|w=${Math.round(i.getBoundingClientRect().width)}`),
      count: count ? count.innerText.trim() : null,
      countStyle: count ? `${cs(count).backgroundColor} ${cs(count).color} ${cs(count).fontSize}/${cs(count).fontWeight}` : null,
      rangeBad: bad ? `${bad.innerText.trim()} | ${cs(bad).backgroundColor} ${cs(bad).color}` : null,
      empty: view.innerText.includes('Seçilmiş aralıqda qeyd yoxdur'),
      head: [...table.querySelectorAll('th')].map((th) => `${th.innerText.trim()}|w=${Math.round(th.getBoundingClientRect().width)}|${cs(th).cursor}|${cs(th).textAlign}`),
      rowCount: trs.length,
      rows: trs.slice(0, n).map((tr) => [...tr.children].map((td) => td.innerText.trim().replace(/\n/g, ' / '))),
      badges: trs.slice(0, n).map((tr) => { const s = tr.children[3]?.querySelector('span'); return s ? `${s.innerText.trim()}|${cs(s).backgroundColor}|${cs(s).color}` : null; }),
      more: more ? `${more.innerText.trim()}|h=${Math.round(more.getBoundingClientRect().height)}` : null,
      widths: { view: Math.round(view.getBoundingClientRect().width), table: Math.round(table.getBoundingClientRect().width), scroller: Math.round(table.parentElement.getBoundingClientRect().width), scrollW: table.parentElement.scrollWidth, docW: document.documentElement.scrollWidth, winW: window.innerWidth },
    };
  }, n);

/** The modal card's grid layout (P:455, P:465, P:17150-17151). */
const modalLayout = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')].filter((d) => { const c = getComputedStyle(d); return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.5)'; }).at(-1);
    const card = ov?.firstElementChild;
    if (!card) return null;
    const grid = card.children[1];
    const g = getComputedStyle(grid);
    const right = grid.children[1];
    return { display: g.display, cols: g.gridTemplateColumns, rightMarginTop: right ? getComputedStyle(right).marginTop : null, cardW: Math.round(card.getBoundingClientRect().width), maxH: getComputedStyle(card).maxHeight };
  });

const dates = (p) => p.locator('main input.agri-dinp[type="date"]');
const search = (p) => p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…');
const goAudit = async (p) => { await nav(p, width, 'Audit jurnalı'); };

try {
  if (part === 'all' || part === 'sahib') {
    const p = await openAs(browser, width, LOGINS.sahib);
    await goAudit(p);
    await step('H head', async () => {
      show('H main lines', await mainLines(p, 4));
      show('H head buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].slice(0, 3).map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim()}|${c.backgroundColor}|${c.color}`; })));
    });
    await step('D default', async () => { show('D default window', await read(p, 6)); });
    await step('D lock line style', async () => {
      show('D lock line', await p.evaluate(() => { const v = [...document.querySelectorAll('main div.agri-view')].find((x) => x.innerText.includes('Dəyişməz jurnal')); const b = v.firstElementChild; const c = getComputedStyle(b); const vc = getComputedStyle(v); return { bar: `${c.padding}|${c.fontSize}|${c.color}|${c.borderBottom}`, view: `${vc.backgroundColor}|${vc.border}|${vc.borderRadius}`, icon: b.querySelector('[data-lucide], svg')?.getAttribute('data-lucide') }; }));
    });

    await step('W wide range', async () => {
      await dates(p).nth(0).fill('2026-01-01'); await wait(p, 600);
      show('W from 2026-01-01', await read(p, 6));
      await p.locator('main button', { hasText: /^Daha / }).click(); await wait(p, 800);
      const r = await read(p, 0);
      show('W after «more» once', { count: r.count, rowCount: r.rowCount, more: r.more });
      await dates(p).nth(0).fill('2026-02-01'); await wait(p, 600);
      const r2 = await read(p, 0);
      show('W from changed to 2026-02-01 (limit kept?)', { count: r2.count, rowCount: r2.rowCount, more: r2.more });
      await search(p).fill('a'); await wait(p, 600);
      const r3 = await read(p, 0);
      show('W search «a» (limit reset?)', { count: r3.count, rowCount: r3.rowCount, more: r3.more });
      await search(p).fill(''); await wait(p, 600);
    });

    await step('S sort', async () => {
      for (const [label, times] of [['Kim', 3], ['Nə vaxt', 2], ['Modul', 2], ['Əməliyyat', 2]]) {
        for (let i = 1; i <= times; i++) {
          await p.locator('main th', { hasText: label }).first().click(); await wait(p, 600);
          const r = await read(p, 3);
          show(`S ${label} click ${i}`, { head: r.head.slice(0, 4).map((h) => h.split('|')[0]), first: r.rows.map((x) => x.slice(0, 4).join(' | ')) });
        }
      }
    });

    await step('Q search', async () => {
      for (const q of ['giriş', 'GİRİŞ', 'Giriş', 'Sahib', '17.07.2026', 'Test aqreqati', 'zzz-yoxdur', '  texnika  ']) {
        await search(p).fill(q); await wait(p, 600);
        const r = await read(p, 2);
        show(`Q «${q}»`, { count: r.count, empty: r.empty, rowCount: r.rowCount, first: r.rows.map((x) => x.slice(0, 5).join(' | ')) });
      }
      await search(p).fill(''); await wait(p, 500);
    });

    await step('R reversed / empty range', async () => {
      await dates(p).nth(0).fill('2026-12-31'); await dates(p).nth(1).fill('2026-01-01'); await wait(p, 600);
      show('R reversed', await read(p, 1));
      await dates(p).nth(0).fill('2020-01-01'); await dates(p).nth(1).fill('2020-01-31'); await wait(p, 600);
      const r = await read(p, 1);
      show('R range with no rows', { count: r.count, empty: r.empty, rangeBad: r.rangeBad, head: r.head.map((h) => h.split('|')[0]) });
      await dates(p).nth(0).fill('2026-07-01'); await dates(p).nth(1).fill('2026-07-01'); await wait(p, 600);
      const r1 = await read(p, 2);
      show('R one day 2026-07-01', { count: r1.count, empty: r1.empty, rangeBad: r1.rangeBad });
      await search(p).fill('test');
      await p.locator('main button', { hasText: 'Təmizlə' }).click(); await wait(p, 600);
      const r2 = await read(p, 2);
      show('R after «× Təmizlə»', { inputs: r2.inputs, count: r2.count, rangeBad: r2.rangeBad });
    });

    await step('M modal', async () => {
      await dates(p).nth(0).fill('2026-01-01'); await wait(p, 500);
      for (const q of ['Test aqreqati', '14.05.2026 09:10', 'Günel', 'dəyişdirildi', 'tara qəbzi', 'avto-qeyd', 'QS-022', 'rədd edildi', 'giriş cəhdi', 'ixrac']) {
        await search(p).fill(q); await wait(p, 500);
        const r = await read(p, 1);
        if (!r.rowCount) { show(`M «${q}»`, 'no row'); continue; }
        await p.locator('main tbody tr').first().locator('td').nth(1).click(); await wait(p, 500);
        show(`M «${q}» row`, r.rows[0]);
        show(`M «${q}» modal`, await dialog(p));
        await closeDialog(p);
      }
      await search(p).fill('Test aqreqati'); await wait(p, 500);
      await p.locator('main tbody tr').first().locator('button[title="Ətraflı bax"]').click(); await wait(p, 500);
      show('M eye button opens', !!(await dialog(p)));
      show('M layout', await modalLayout(p));
      await p.keyboard.press('Escape'); await wait(p, 400);
      show('M open after Escape', !!(await dialog(p)));
      await p.mouse.click(8, 8); await wait(p, 400);
      show('M open after outside click', !!(await dialog(p)));
      await p.locator('button:visible:has([data-lucide="x"])').last().click(); await wait(p, 400);
      show('M open after ×', !!(await dialog(p)));
      await search(p).fill(''); await wait(p, 400);
    });

    await step('X export', async () => {
      await p.locator('main button', { hasText: 'İxrac' }).first().click(); await wait(p, 700);
      const readEx = () => p.evaluate(() => {
        const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'audit'));
        let box = sel; for (let i = 0; i < 4 && box; i++) box = box.parentElement;
        const opts = sel ? [...sel.options].map((o) => o.text) : [];
        return { value: sel?.value, options: sel ? [...sel.options].map((o) => `${o.value}=${o.text}`) : null, text: box ? box.innerText.split('\n').map((t) => t.trim()).filter((t) => t && !opts.includes(t)).slice(0, 12) : null };
      });
      show('X drawer', await readEx());
      const sel = p.locator('select:visible').filter({ has: p.locator('option[value="audit"]') });
      await sel.selectOption('audit'); await wait(p, 500);
      show('X drawer type audit', await readEx());
      await p.locator('button:visible', { hasText: /^(Ləğv et|İmtina|Bağla)$/ }).last().click().catch(() => {});
      await wait(p, 400);
    });

    await step('F orchards', async () => {
      for (const n of ['Bütün bağlar', 'Şamaxı Bağı', 'QA-Bağ']) {
        try { await farm(p, width, n); } catch (e) { show(`F ${n} pick FAILED`, String(e).split('\n')[0]); continue; }
        await wait(p, 600);
        const r = await read(p, 2);
        show(`F ${n}`, r ? { count: r.count, rowCount: r.rowCount, first: r.rows.map((x) => x.slice(0, 4).join(' | ')) } : { main: await mainLines(p, 2), toasts: await toasts(p) });
      }
    });
    await p.context().close();
  }

  if (part === 'all' || part === 'roles') {
    for (const [who, email] of [['Operator kamran', LOGINS.operator], ['Mühasib test', LOGINS.muhasib], ['qa-aqronom', LOGINS.qaAqronom], ['qa-baxis', LOGINS.qaBaxis], ['qa-muhasib', LOGINS.qaMuhasib], ['qa-operator', LOGINS.qaOperator]]) {
      await step(`R ${who}`, async () => {
        const q = await openAs(browser, width, email);
        show(`R ${who} landing`, await mainLines(q, 2));
        if (width < 820) { await q.locator('button:visible').first().click(); await wait(q, 500); }
        const navTxt = (await q.locator('.agri-nav').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
        show(`R ${who} nav`, navTxt);
        if (width < 820) { await q.keyboard.press('Escape'); await wait(q, 300); }
        if (navTxt.some((t) => t.startsWith('Audit jurnalı'))) {
          await nav(q, width, 'Audit jurnalı');
          const r = await read(q, 3);
          show(`R ${who} audit`, r && { count: r.count, rowCount: r.rowCount, first: r.rows.map((x) => x.slice(0, 5).join(' | ')) });
          show(`R ${who} head`, await mainLines(q, 4));
          await step(`R ${who} İxrac`, async () => {
            await q.locator('main button', { hasText: 'İxrac' }).first().click(); await wait(q, 600);
            const o = await q.evaluate(() => { const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && s.options.length > 3); return sel ? { value: sel.value, options: [...sel.options].map((x) => x.value) } : null; });
            show(`R ${who} export`, { options: o, toasts: await toasts(q) });
          });
        }
        await q.context().close();
      });
    }
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
