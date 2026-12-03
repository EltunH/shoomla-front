// Group LG slice LG3: the «Audit jurnalı» filter logic and paging of the prototype, live, for the inventory
// `docs/inventory/drafts/lg3-audit-filters-paging.md` (map `wiki/prototype/Audit Logic.md` §3 logic, §6, §10). The map's
// own run (`lg0-audit-proto.mjs`) covers the default window, the wide range, one «more», every sort, eight searches,
// the reversed and empty ranges and «Təmizlə»; this run adds the behaviour-table edges: focus + Tab, the same value
// again, one letter, blanks, Enter, a cleared date input, one day, a range reversed by one day, «Təmizlə» on the
// default state, after «more» and after a sort, a double click on «Təmizlə» and on «more», the last page, «more» by
// keyboard, «more» kept across a sort and an orchard change, and the 390 bar layout.
// Writes stay in the throw-away browser context (sign-in writes a «Giriş · giriş etdi» row there).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/lg/lg3-audit-filters-paging-proto.mjs [width] [part]
//   part: all (default) | paging (only the «P paging» step, on a fresh sign-in)
import { chromium, LOGINS, openAs, show, wait, step } from '../s3-au/au-lib.mjs';
import { nav, farm } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const all = part === 'all';
const browser = await chromium.launch();

/** Count, badge, inputs, empty state, sort heads, rows on screen and the «more» button. */
const read = (p) =>
  p.evaluate(() => {
    const view = [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Dəyişməz jurnal'));
    if (!view) return null;
    const bar = view.firstElementChild;
    const spans = [...bar.querySelectorAll('span')];
    const count = spans.find((s) => s.classList.contains('tnum'));
    const bad = spans.find((s) => s.innerText.includes('Aralıq tərsdir'));
    const more = [...view.querySelectorAll('button')].find((b) => /^Daha /.test(b.innerText.trim()));
    return {
      inputs: [...bar.querySelectorAll('input')].map((i) => `${i.type}=${i.value}`),
      count: count ? count.innerText.trim() : null,
      bad: !!bad,
      empty: view.innerText.includes('Seçilmiş aralıqda qeyd yoxdur'),
      sort: [...view.querySelectorAll('th')].map((th) => th.innerText.trim()).filter((t) => /[↑↓]/.test(t)),
      rows: view.querySelectorAll('tbody tr').length,
      first: [...(view.querySelector('tbody tr')?.children ?? [])].slice(0, 4).map((td) => td.innerText.trim().replace(/\n/g, ' / ')).join(' | '),
      more: more ? more.innerText.trim() : null,
    };
  });

/** What has the focus: tag, type, placeholder or text. */
const focused = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return 'body';
    return `${a.tagName.toLowerCase()}${a.type ? `[${a.type}]` : ''}|${(a.placeholder || a.innerText || a.value || '').trim().slice(0, 40)}`;
  });

/** Boxes of the filter bar's controls (390 wrap). */
const barBoxes = (p) =>
  p.evaluate(() => {
    const view = [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Dəyişməz jurnal'));
    const bar = view.firstElementChild;
    const box = (el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
    return {
      bar: box(bar),
      controls: [...bar.querySelectorAll('input, button, span.tnum')].map((el) => `${el.tagName.toLowerCase()}${el.type ? `[${el.type}]` : ''} ${box(el)}`),
      moreBtn: (() => { const b = [...view.querySelectorAll('button')].find((x) => /^Daha /.test(x.innerText.trim())); return b ? box(b) : null; })(),
      docW: document.documentElement.scrollWidth,
    };
  });

const dates = (p) => p.locator('main input.agri-dinp[type="date"]');
const search = (p) => p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…');
const more = (p) => p.locator('main button', { hasText: /^Daha / });
const clear = (p) => p.locator('main button', { hasText: 'Təmizlə' });

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await nav(p, width, 'Audit jurnalı');

  if (all) await step('T focus + Tab', async () => {
    const before = await read(p);
    await search(p).focus();
    const walk = [await focused(p)];
    for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); walk.push(await focused(p)); }
    show('T tab walk from the search', walk);
    show('T after Tab without typing', { same: JSON.stringify(before) === JSON.stringify(await read(p)), now: await read(p) });
  });

  if (all) await step('Q search edges', async () => {
    await dates(p).nth(0).fill('2026-01-01'); await wait(p, 500);
    for (const q of ['e', 'ə', '   ', 'giriş etdi', 'sahib@agroshefa.az', '₼', '14 000']) {
      await search(p).fill(q); await wait(p, 500);
      const r = await read(p);
      show(`Q «${q}»`, { count: r.count, empty: r.empty, rows: r.rows, more: r.more });
    }
    await search(p).fill('giriş'); await wait(p, 400);
    await p.keyboard.press('Enter'); await wait(p, 400);
    show('Q Enter in the search', await read(p));
    await search(p).fill(''); await wait(p, 400);
  });

  if (all) await step('L limit and the same search again', async () => {
    await search(p).fill('a'); await wait(p, 400);
    await more(p).click(); await wait(p, 600);
    show('L «a» + more', await read(p));
    await search(p).fill('a'); await wait(p, 500);
    show('L the same «a» filled again', await read(p));
    await more(p).click(); await wait(p, 600);
    await search(p).press('End'); await search(p).press('Shift+Home'); await wait(p, 200);
    await search(p).type('a'); await wait(p, 500);
    show('L «a» typed over «a» (same value)', await read(p));
    await search(p).fill(''); await wait(p, 400);
    show('L search emptied (limit?)', await read(p));
  });

  if (all) await step('D date edges', async () => {
    await dates(p).nth(0).fill('2026-01-01'); await wait(p, 400);
    await dates(p).nth(0).fill(''); await wait(p, 500);
    show('D from cleared', await read(p));
    await dates(p).nth(1).fill('2026-10-01'); await wait(p, 400);
    await dates(p).nth(1).fill(''); await wait(p, 500);
    show('D to cleared', await read(p));
    await dates(p).nth(0).fill('2026-10-21'); await dates(p).nth(1).fill('2026-10-21'); await wait(p, 500);
    show('D one day 2026-10-21', await read(p));
    await dates(p).nth(0).fill('2026-10-21'); await wait(p, 500);
    show('D same from again', await read(p));
    await dates(p).nth(0).fill('2026-10-22'); await wait(p, 500);
    show('D from one day after to', await read(p));
    await search(p).fill('giriş'); await wait(p, 500);
    show('D reversed + search', await read(p));
    await search(p).fill(''); await wait(p, 300);
  });

  if (all) await step('C «Təmizlə»', async () => {
    await clear(p).click(); await wait(p, 500);
    show('C on the default state', await read(p));
    await dates(p).nth(0).fill('2026-01-01'); await wait(p, 400);
    await more(p).click(); await wait(p, 600);
    await p.locator('main th', { hasText: 'Kim' }).first().click(); await wait(p, 500);
    await search(p).fill('test'); await wait(p, 400);
    await clear(p).dblclick(); await wait(p, 600);
    show('C double click after range + more + sort + search', await read(p));
    await dates(p).nth(0).fill('2026-01-01'); await wait(p, 500);
    show('C wide range again (limit and sort kept?)', await read(p));
    await p.locator('main th', { hasText: 'Kim' }).first().click(); await wait(p, 400);
    await p.locator('main th', { hasText: 'Kim' }).first().click(); await wait(p, 400);
  });

  await step('P paging', async () => {
    await clear(p).click(); await wait(p, 400);
    await dates(p).nth(0).fill('2026-01-01'); await wait(p, 400);
    await search(p).fill('texnika'); await wait(p, 500);
    show('P «texnika» first page', await read(p));
    await more(p).click(); await wait(p, 600);
    show('P «texnika» last page', await read(p));
    await search(p).fill(''); await wait(p, 500);
    show('P start', await read(p));
    await more(p).dblclick(); await wait(p, 800);
    show('P double click «more»', await read(p));
    await more(p).focus(); await p.keyboard.press('Enter'); await wait(p, 600);
    show('P Enter on «more»', await read(p));
    await p.keyboard.press(' '); await wait(p, 600);
    show('P Space on «more»', await read(p));
    // A locator click on the head timed out after 200 rows (first run); a DOM click is the same handler (P:10173-10176).
    await p.evaluate(() => [...document.querySelectorAll('main th')].find((th) => th.innerText.trim().startsWith('MODUL'))?.click()); await wait(p, 800);
    show('P after a sort click', await read(p));
    try { await farm(p, width, 'Şamaxı Bağı'); await wait(p, 600); show('P after an orchard change', await read(p)); } catch (e) { show('P orchard FAILED', String(e).split('\n')[0]); }
  });

  if (all) await step('W 390 layout', async () => { show('W bar boxes', await barBoxes(p)); });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
