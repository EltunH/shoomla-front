// Gate BG6 checker C: finance «İxrac» drawer as sahib@ on Quba (FC3 E-1 .. E-9, E-12, E-16; B-1 .. B-6, B-15).
// Initial type per tab, option list, drawer box, Escape and outside click, hint per type, button state, the three
// money files (saved and parsed: BOM, quoting, CRLF, head, row count = hint count, columns, number format, order).
// Usage: node scripts/parity/gates/bg6/C/C-app-files.mjs [width] > <scratch>/C-app-files-<width>.txt
import { box, flush, open, overflow, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { brief, distinct, download, drawer, exportBtn, hint, openExport, options, step, typeSel, width } from './c-lib.mjs';

const TABS = [
  ['', 'Gəlir'],
  ['opex', 'Məsrəf'],
  ['cash', 'Kassa'],
  ['cost-price', 'Maya'],
  ['capex', 'Sərmayə'],
  ['shipments', 'Göndərmələr'],
  ['storage-lots', 'Saxlama lotları'],
  ['write-offs', 'Ziyan'],
];
const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  for (const [tab, label] of TABS) {
    await step(`E-1 ${label}`, async () => {
      await p.evaluate((q) => { history.pushState({}, '', `/finance${q ? `?tab=${q}` : ''}`); dispatchEvent(new PopStateEvent('popstate')); }, tab);
      await wait(p, 1300);
      await openExport(p);
      show(`E-1 ${label} initial`, { value: await typeSel(p).inputValue(), hint: await hint(p) });
      await drawer(p).getByRole('button', { name: 'Ləğv et', exact: true }).click();
      await wait(p, 400);
    });
  }
  await p.evaluate(() => { history.pushState({}, '', '/finance'); dispatchEvent(new PopStateEvent('popstate')); });
  await wait(p, 1300);
  await step('E-2 drawer', async () => {
    await openExport(p);
    show('E-3 options', await options(p));
    show('E-2 drawer box', await box(drawer(p)));
    show('E-2 drawer text', (await drawer(p).innerText()).replace(/\n+/g, ' | '));
    show('E-2 overflow', await overflow(p));
    const hintBox = drawer(p).locator('p').filter({ hasText: 'sətir' }).first();
    show('E-2 hint style', await hintBox.evaluate((e) => { const c = getComputedStyle(e); return [c.fontSize, c.color, c.backgroundColor, c.borderTopColor, c.borderRadius, c.padding, c.lineHeight].join(' / '); }));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    show('B-15 Escape keeps it', await drawer(p).isVisible());
    if (width >= 768) {
      await p.mouse.click(60, 450);
      await wait(p, 500);
      show('B-15 outside click keeps it', await drawer(p).isVisible());
      if (!(await drawer(p).isVisible())) await openExport(p);
    }
    // Focus + Tab order inside the drawer.
    await typeSel(p).focus();
    const order = [];
    for (let i = 0; i < 4; i += 1) {
      await p.keyboard.press('Tab');
      order.push(await p.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.innerText || document.activeElement?.tagName || '').trim().slice(0, 30)));
    }
    show('E-2 Tab order from the select', order);
    for (const v of ['maya', 'mayaiz', 'audit', 'ziyan', 'fin', 'maya', 'fin']) {
      await typeSel(p).selectOption(v);
      await wait(p, 900);
      show(`E-16 hint ${v}`, { hint: await hint(p), disabled: await exportBtn(p).isDisabled() });
    }
  });
  const counts = {};
  for (const v of ['fin', 'maya', 'mayaiz']) {
    await step(`file ${v}`, async () => {
      if (!(await drawer(p).isVisible())) await openExport(p);
      await typeSel(p).selectOption(v);
      await wait(p, 900);
      const h = await hint(p);
      counts[v] = Number(/· (\d+) sətir/.exec(h ?? '')?.[1] ?? NaN);
      const f = await download(p, `app${width}`);
      show(`E-9 ${v} file`, brief(f));
      show(`E-9 ${v} hint count = file rows`, counts[v] === f.rows);
      if (v === 'fin' && f.parsed) {
        show('E-6 fin Növ', distinct(f, 'Növ'));
        show('E-6 fin Ödəniş', distinct(f, 'Ödəniş'));
        show('E-6 fin Status', distinct(f, 'Status'));
        show('E-6 fin Bağ', distinct(f, 'Bağ'));
        const mi = f.parsed[0].indexOf('Məbləğ (₼)');
        const amounts = f.parsed.slice(1).map((r) => r[mi]);
        show('E-6 fin amounts sample', amounts.slice(0, 12));
        show('E-6 fin amounts with a dot / space / non-number', amounts.filter((a) => /\.|\s|[^0-9,\-']/.test(a)).slice(0, 10));
        show('B-16 fin cells starting with an apostrophe', f.parsed.slice(1).flat().filter((c) => c.startsWith("'")).slice(0, 10));
        const ti = f.parsed[0].indexOf('Tarix');
        const iso = f.parsed.slice(1).map((r) => r[ti].split('.').reverse().join('-'));
        show('E-5 fin newest first', iso.every((d, i) => i === 0 || iso[i - 1] >= d));
        show('E-5 fin date range', [iso.at(-1), iso[0]]);
        show('E-6 fin purchase / payment rows', f.parsed.slice(1).filter((r) => /Anbar alışı|Ödəniş —|Anbar transferi/.test(r[1])).slice(0, 6).map((r) => r.join(';')));
        show('E-6 fin void rows', f.parsed.slice(1).filter((r) => r[8] === 'ləğv').map((r) => r.slice(0, 3).join(';')).slice(0, 6));
      }
      if (v !== 'fin' && f.parsed) show(`E-7/8 ${v} rows 1..5`, f.parsed.slice(1, 6).map((r) => r.join(';')));
      if (v === 'mayaiz' && f.parsed) {
        const pi = f.parsed[0].indexOf('Pay (₼)');
        show('E-8 mayaiz Pay sample', f.parsed.slice(1, 15).map((r) => r[pi]));
        show('E-8 mayaiz Tip', distinct(f, 'Tip'));
      }
    });
  }
  flush('app', log);
} finally {
  await browser.close();
}
