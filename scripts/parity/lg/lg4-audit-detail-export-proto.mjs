// Group LG slice LG4: the «Audit qeydinin təfsilatı» modal and the «İxrac» export of the «Audit jurnalı» page in the
// prototype, live, for the inventory `docs/inventory/drafts/lg4-audit-detail-export.md` (map
// `wiki/prototype/Audit Logic.md` §7, §8). The map's own run (`lg0-audit-proto.mjs`) covers ten modal rows, the grid,
// Escape / outside click / × and the drawer's type list; this run adds: the keyboard path to «Bax» and the row, focus on
// open and Tab inside the modal, × by keyboard, the scroll lock, a double click on a row, the card's inner scroll at a
// long row, the audit export with a filter set (rows, file name, BOM, separator, header, first lines), the export's own
// journal row and toast, the drawer's Escape / outside click on the audit type, the «Bütün bağlar» hint, and qa-baxis.
// Writes stay in the throw-away browser context (sign-in and the export each write a journal row there).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/lg/lg4-audit-detail-export-proto.mjs [width] [part]
//   part: all (default) | modal | export | baxis
import { readFileSync } from 'node:fs';
import { chromium, LOGINS, openAs, show, wait, step, dialog, toasts } from '../s3-au/au-lib.mjs';
import { nav, farm } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

const dates = (p) => p.locator('main input.agri-dinp[type="date"]');
const search = (p) => p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…');
const count = (p) => p.evaluate(() => document.querySelector('main div.agri-view span.tnum')?.innerText.trim() ?? null);
const focused = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return 'body';
    const inModal = !!a.closest('div[style*="position: fixed"], div[style*="position:fixed"]');
    return `${a.tagName.toLowerCase()}|${(a.getAttribute('title') || a.innerText || a.placeholder || '').trim().slice(0, 30)}|inModal=${inModal}`;
  });
const overlays = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => { const c = getComputedStyle(d); return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.5)'; }).length);
const cardScroll = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')].filter((d) => { const c = getComputedStyle(d); return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.5)'; }).at(-1);
    const card = ov?.firstElementChild;
    return card ? { clientH: card.clientHeight, scrollH: card.scrollHeight, overflowY: getComputedStyle(card).overflowY, maxH: getComputedStyle(card).maxHeight } : null;
  });
const bodyLock = (p) =>
  p.evaluate(() => ({ html: getComputedStyle(document.documentElement).overflow, body: getComputedStyle(document.body).overflow, main: getComputedStyle(document.querySelector('main')).overflow }));
const drawerText = (p) =>
  p.evaluate(() => {
    const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'audit'));
    if (!sel) return null;
    let box = sel; for (let i = 0; i < 4 && box; i++) box = box.parentElement;
    const opts = [...sel.options].map((o) => o.text);
    return { value: sel.value, text: box.innerText.split('\n').map((t) => t.trim()).filter((t) => t && !opts.includes(t)).slice(0, 8) };
  });
const pickAudit = async (p) => {
  await p.locator('main button', { hasText: 'İxrac' }).first().click(); await wait(p, 700);
  await p.locator('select:visible').filter({ has: p.locator('option[value="audit"]') }).selectOption('audit'); await wait(p, 500);
};

try {
  if (part === 'all' || part === 'modal') {
    const p = await openAs(browser, width, LOGINS.sahib);
    await nav(p, width, 'Audit jurnalı');
    await dates(p).nth(0).fill('2026-01-01'); await wait(p, 500);

    await step('K keyboard', async () => {
      show('K row tabIndex / role', await p.evaluate(() => { const tr = document.querySelector('main tbody tr'); return { tabIndex: tr.tabIndex, role: tr.getAttribute('role') }; }));
      await search(p).fill('Test aqreqati'); await wait(p, 500);
      await search(p).focus();
      const walk = [];
      for (let i = 0; i < 12; i++) {
        await p.keyboard.press('Tab'); const f = await focused(p); walk.push(f);
        if (f.includes('Ətraflı bax')) break;
      }
      show('K tab walk to «Bax»', walk);
      await p.keyboard.press('Enter'); await wait(p, 500);
      show('K Enter on «Bax» opens', !!(await dialog(p)));
      show('K focus after open', await focused(p));
      const inside = [];
      for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); inside.push(await focused(p)); }
      show('K Tab x4 while open', inside);
      show('K scroll lock while open', await bodyLock(p));
      await p.locator('button:visible:has([data-lucide="x"])').last().focus();
      await p.keyboard.press('Enter'); await wait(p, 400);
      show('K Enter on × closes', !(await dialog(p)));
      show('K focus after close', await focused(p));
      show('K scroll lock after close', await bodyLock(p));
    });

    await step('D double click a row', async () => {
      await p.locator('main tbody tr').first().locator('td').nth(1).dblclick(); await wait(p, 500);
      show('D overlays after a double click', await overlays(p));
      await p.locator('button:visible:has([data-lucide="x"])').last().click(); await wait(p, 400);
      show('D overlays after ×', await overlays(p));
    });

    await step('L long rows', async () => {
      for (const q of ['QS-022', 'ÖD-066', 'avto-qeyd: sahə işi jurnalı', 'Reyestr']) {
        await search(p).fill(q); await wait(p, 500);
        if (!(await p.locator('main tbody tr').count())) { show(`L «${q}»`, 'no row'); continue; }
        await p.locator('main tbody tr').first().locator('td').nth(1).click(); await wait(p, 500);
        const d = await dialog(p);
        show(`L «${q}» modal`, { box: d?.box, parts: d?.text.slice(d.text.indexOf('DƏYIŞIKLIK — TƏFƏRRÜAT') + 1), scroll: await cardScroll(p) });
        await p.locator('button:visible:has([data-lucide="x"])').last().click(); await wait(p, 400);
      }
      await search(p).fill(''); await wait(p, 300);
    });
    await p.context().close();
  }

  if (part === 'all' || part === 'export') {
    const p = await openAs(browser, width, LOGINS.sahib);
    await nav(p, width, 'Audit jurnalı');
    await step('X export with a filter set', async () => {
      await dates(p).nth(0).fill('2026-01-01'); await wait(p, 400);
      await search(p).fill('ixrac'); await wait(p, 500);
      show('X journal «ixrac» before', await count(p));
      await pickAudit(p);
      show('X drawer audit (filter «ixrac» on the page)', await drawerText(p));
      await p.keyboard.press('Escape'); await wait(p, 400);
      show('X drawer after Escape', !!(await drawerText(p)));
      await p.mouse.click(10, 450); await wait(p, 400);
      show('X drawer after an outside click', !!(await drawerText(p)));
      if (!(await drawerText(p))) await pickAudit(p);
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.locator('button:visible', { hasText: /^İxrac et$/ }).last().click()]);
      const path = await dl.path();
      const raw = readFileSync(path);
      const text = raw.toString('utf8');
      const lines = text.split('\r\n');
      show('X file', { name: dl.suggestedFilename(), bytes: raw.length, bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, crlf: text.includes('\r\n'), lines: lines.filter(Boolean).length, head: lines.slice(0, 3).map((l) => l.replace(/^﻿/, '')) });
      show('X toasts', await toasts(p));
      await wait(p, 600);
      show('X drawer closed after download', !(await drawerText(p)));
      await search(p).fill('ixrac '); await wait(p, 300); await search(p).fill('ixrac'); await wait(p, 500);
      show('X journal «ixrac» after', await count(p));
      show('X newest row', await p.evaluate(() => [...(document.querySelector('main tbody tr')?.children ?? [])].slice(0, 5).map((td) => td.innerText.trim().replace(/\n/g, ' / ')).join(' | ')));
      await search(p).fill('Hesabat'); await wait(p, 500);
      show('X «Hesabat» rows', await count(p));
    });
    await step('F «Bütün bağlar» hint', async () => {
      await farm(p, width, 'Bütün bağlar'); await wait(p, 500);
      await pickAudit(p);
      show('F drawer audit under «Bütün bağlar»', await drawerText(p));
      await p.locator('button:visible', { hasText: /^Ləğv et$/ }).last().click(); await wait(p, 400);
      show('F drawer after «Ləğv et»', !!(await drawerText(p)));
    });
    await p.context().close();
  }

  if ((part === 'all' || part === 'baxis') && width >= 820) {
    const q = await openAs(browser, width, LOGINS.qaBaxis);
    await step('B qa-baxis', async () => {
      await nav(q, width, 'Audit jurnalı');
      await pickAudit(q);
      show('B qa-baxis drawer audit', await drawerText(q));
      await q.locator('main tbody tr, tbody tr').first().locator('td').nth(1).click({ trial: true }).catch(() => {});
    });
    await q.context().close();
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
