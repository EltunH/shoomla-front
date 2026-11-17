// Gate IM round 2 (G-1, G-2, G-3, Q196 b): the field-work `fw` export of every row before and after a journal import
// (normal rows must not change), the detail «İcra edənlər» of imported lines (with / without a count, none) and of a
// normal line, and the kvartal matching of the import (own term, «kvartal», another word, label only, ambiguous,
// unknown). At 1280 also Şamaxı Bağı («Parsel») and a free-text term on Quba Bağı set in the running mock
// (`FARM_SETTINGS.f1.terminologyL2`, the app has no term write: TermToggle is ComingSoon), read back in the import,
// journal, export and land screen. In-app navigation only.
// Usage: node scripts/parity/gate-im/r2-fw.mjs [width]   (writes out/r2/fw-r2-{width}.txt and the csv files)
import { appModal, chromium, farmSwitch, flush, keepFile, nav, openApp, readDownload, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const wide = width >= 1000;
const HEAD = 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd';
const browser = await chromium.launch();
const p = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
await p.locator('main h1').first().waitFor();
await p.waitForTimeout(900);
const errors = [];
p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
const dlg = () => p.locator('[role="dialog"]').last();
const paste = async (text) => { await dlg().locator('textarea').fill(text); await p.waitForTimeout(1200); };
const openImport = async () => { await p.getByRole('button', { name: 'İmport', exact: true }).click(); await p.waitForTimeout(400); };
const closeDialog = async () => { if (await p.locator('[role="dialog"]').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(350); } };
const search = p.locator('main input[type=search]').first();
const clearFilters = async () => {
  const b = p.locator('main button', { hasText: /Filtri təmizlə|^Təmizlə/ }).first();
  if (await b.count()) { await b.click(); await p.waitForTimeout(800); }
};
const setSearch = async (q) => {
  for (let i = 0; i < 40 && !(await search.isEnabled()); i += 1) await p.waitForTimeout(250);
  await search.fill(q);
  await p.waitForTimeout(900);
};
const rowsText = (re) =>
  p.evaluate((src) => [...document.querySelectorAll('main tr, main li, main [role="row"]')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => new RegExp(src).test(t)), re);

/** The «İcra edənlər» cell of the open detail: each row's parts with text, box and style. */
const measure = () =>
  p.evaluate(() => {
    const label = [...document.querySelectorAll('[role="dialog"] span')].find((e) => e.offsetParent && e.innerText.trim() === 'İcra edənlər');
    if (!label) return 'no «İcra edənlər»';
    const cell = label.parentElement;
    const box = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
    const style = (e) => { const c = getComputedStyle(e); return `${c.fontSize} ${c.fontWeight} ${c.color}`; };
    return {
      cell: `${box(cell)} padding ${getComputedStyle(cell).padding}`,
      label: `${label.innerText} ${style(label)}`,
      rows: [...cell.children].slice(1).map((row) => ({ box: box(row), gap: getComputedStyle(row).gap, parts: [...row.children].map((part) => `${part.innerText.trim()} | ${box(part)} | ${style(part)}`) })),
    };
  });
const openDetail = async (text) => {
  const hit = p.locator('main tr, main li').filter({ hasText: text }).first();
  if (!(await hit.count())) return false;
  await hit.locator('td, div, span').first().click().catch(() => hit.click());
  await p.waitForTimeout(900);
  return (await p.locator('[role="dialog"]').count()) > 0;
};
const dls = [];
p.on('download', (d) => dls.push(d));
const exportFw = async (tag) => {
  const n = dls.length;
  await p.getByRole('button', { name: 'İxrac', exact: true }).click();
  await p.waitForTimeout(700);
  await p.getByRole('dialog', { name: 'Hesabat ixracı' }).getByRole('button', { name: 'İxrac et' }).click();
  await p.waitForTimeout(1500);
  await closeDialog();
  if (!dls[n]) { show(`${tag} export`, { downloads: 0, toast: await toasts(p) }); return null; }
  const buf = await readDownload(dls[n]);
  keepFile(`fw-${tag}-${width}.csv`, buf);
  return buf.toString('utf8').split('\r\n').filter(Boolean);
};

try {
  await clearFilters();
  // Normal rows before any import.
  const before = await exportFw('before');
  show('X0 before', { rows: before?.length, head: before?.[0], dashKv: before?.filter((l) => l.split(';')[3] === '"—"').length, dashPlan: before?.filter((l) => l.split(';')[5] === '"—"').length, dashCrew: before?.filter((l) => l.split(';')[8] === '"—"').length, emptyCrew: before?.filter((l) => l.split(';')[8] === '""').length });

  // A normal line with a crew: its «İcra edənlər» (must be unchanged by the fix).
  await setSearch('nəfər');
  const normal = (await rowsText('nəfər'))[0];
  show('N0 normal row', normal);
  const normalDoc = /Sİ-\d+/.exec(normal ?? '')?.[0];
  if (normalDoc && (await openDetail(normalDoc))) {
    show('N1 normal detail', { text: await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(-14)), cell: await measure() });
    await closeDialog();
  }
  await setSearch('');

  // Q196 b dry run on Quba Bağı (term «Kvartal»; Alma 1-3, Şaftalı 1).
  await openImport();
  await paste([
    HEAD,
    '01.10.2026;Ot biçini;Alma bağı · 2-ci kvartal;;;;own term',
    '02.10.2026;Ot biçini;Alma bağı · 2-ci Kvartal;;;;own term caps',
    '03.10.2026;Ot biçini;Alma bağı · 2-ci parsel;;;;parsel',
    '04.10.2026;Ot biçini;Alma bağı · 2-ci blokxyz;;;;any word',
    '05.10.2026;Ot biçini;3-cü kvartal;;;;label only unique',
    '06.10.2026;Ot biçini;3-cü sahə;;;;label only other word',
    '07.10.2026;Ot biçini;1-ci kvartal;;;;label only ambiguous',
    '08.10.2026;Ot biçini;Alma bağı · 9-cu kvartal;;;;unknown number',
    '09.10.2026;Ot biçini;Armud bağı · 2-ci kvartal;;;;unknown product',
    '10.10.2026;Ot biçini;Alma bağı · 2-ci;;;;no word',
    '11.10.2026;Ot biçini;Alma bağı · 2-ci iki söz;;;;two words',
    '12.10.2026;Ot biçini;Kvartal;;;;term only',
    '13.10.2026;Ot biçini;ALMA BAĞI · 2-Cİ PARSEL;;;;caps other word',
    '14.10.2026;Ot biçini;Alma bağı · 2-ci  kvartal;;;;double space',
  ].join('\n'));
  let m = await appModal(p);
  show('Q1 Quba kvartal variants', { map: m.map, counts: m.counts, rows: m.rows });

  // Save set: no kvartal no crew; another word + crew + count; label only + crew without count; caps own term.
  await paste([
    HEAD,
    '15.10.2026;Ot biçini;;;;;r2 nokv',
    '16.10.2026;Ot biçini;Alma bağı · 2-ci parsel;R2 briqada;3;;r2 crew count',
    '17.10.2026;Ot biçini;3-cü blok;R2 solo;;;r2 crew nocount',
    '18.10.2026;Ot biçini;alma bağı · 1-ci KVARTAL;;;;r2 caps',
  ].join('\n'));
  m = await appModal(p);
  show('S0 save set', { counts: m.counts, rows: m.rows, save: m.save?.text });
  await dlg().getByRole('button', { name: /^Yaz — / }).click();
  await p.waitForTimeout(1500);
  show('S1 saved', await toasts(p));
  await clearFilters();
  await setSearch('r2');
  show('J1 journal rows', await rowsText('r2|R2'));
  for (const [tag, text] of [['nokv', '15.10.2026'], ['crew count', '16.10.2026'], ['crew nocount', '17.10.2026'], ['caps', '18.10.2026']]) {
    if (await openDetail(text)) {
      show(`J2 detail ${tag}`, { head: await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 3)), cell: await measure() });
      await closeDialog();
    } else show(`J2 detail ${tag}`, 'row not found');
  }
  await setSearch('');
  await clearFilters();
  const after = await exportFw('after');
  const imported = (after ?? []).filter((l) => !(before ?? []).includes(l));
  const lost = (before ?? []).filter((l) => !(after ?? []).includes(l));
  show('X1 after', { rows: after?.length, newLines: imported, beforeLinesMissingAfter: lost });

  if (wide) {
    // Şamaxı Bağı, own term «Parsel» (Q179 a, Q196 b): its normal rows and the matching.
    await farmSwitch(p, 'Şamaxı Bağı');
    await p.waitForTimeout(800);
    await clearFilters();
    const sh = await exportFw('samaxi');
    show('X2 Şamaxı', { rows: sh?.length, head: sh?.[0], kvCells: [...new Set((sh ?? []).slice(1).map((l) => l.split(';')[3]))], dashPlan: sh?.filter((l) => l.split(';')[5] === '"—"').length, dashCrew: sh?.filter((l) => l.split(';')[8] === '"—"').length });
    await openImport();
    await paste([
      'Tarix;İş növü;Parsel;Briqada;Say;Fakt;Qeyd',
      '01.10.2026;Ot biçini;Üzüm bağı · 1-ci parsel;;;;own',
      '02.10.2026;Ot biçini;Üzüm bağı · 1-ci kvartal;;;;kvartal',
      '03.10.2026;Ot biçini;Üzüm bağı · 1-ci sahə;;;;another',
      '04.10.2026;Ot biçini;1-ci Parsel;;;;label',
      '05.10.2026;Ot biçini;Üzüm bağı · 9-cu parsel;;;;unknown',
    ].join('\n'));
    m = await appModal(p);
    show('Q2 Şamaxı variants', { map: m.map, counts: m.counts, rows: m.rows });
    await closeDialog();

    // A free-text term on Quba Bağı, set in the running mock; the settings answer is stale after 30 s.
    await farmSwitch(p, 'Quba Bağı');
    const inject = await p.evaluate(async () => {
      const src = await (await fetch('/src/mocks/handlers/fieldWork.ts')).text();
      const url = /from\s+["'](\/src\/mocks\/fixtures\.ts[^"']*)["']/.exec(src)?.[1];
      const mod = await import(url);
      mod.FARM_SETTINGS.f1.terminologyL2 = 'Əbdülrəhim';
      return { url, now: mod.FARM_SETTINGS.f1.terminologyL2 };
    });
    show('T0 injected', inject);
    await p.waitForTimeout(31000);
    await nav(p, 'Materiallar & Anbar');
    await nav(p, 'Sahə işləri');
    await openImport();
    await paste([
      'Tarix;İş növü;Əbdülrəhim;Briqada;Say;Fakt;Qeyd',
      '01.11.2026;Ot biçini;Alma bağı · 2-ci Əbdülrəhim;;;;as typed',
      '02.11.2026;Ot biçini;Alma bağı · 2-ci əbdülrəhim;;;;lower',
      '03.11.2026;Ot biçini;Alma bağı · 2-ci kvartal;;;;kvartal',
      '04.11.2026;Ot biçini;2-ci Əbdülrəhim;;;;label only',
      '05.11.2026;Ot biçini;Əbdülrəhim;;;;term only',
      '06.11.2026;Ot biçini;Alma bağı · 9-cu Əbdülrəhim;;;;unknown',
      '07.11.2026;Ot biçini;1-ci Əbdülrəhim;;;;ambiguous',
    ].join('\n'));
    m = await appModal(p);
    show('T1 free-text term preview', { title: m.title, map: m.map, counts: m.counts, rows: m.rows, info: await p.evaluate(() => [...document.querySelectorAll('[role="dialog"] p')].map((e) => e.innerText).filter((t) => /Hər sətir/.test(t))) });
    await paste(['Tarix;İş növü;Əbdülrəhim;Briqada;Say;Fakt;Qeyd', '19.10.2026;Ot biçini;Alma bağı · 2-ci Əbdülrəhim;;;;r2 term'].join('\n'));
    await dlg().getByRole('button', { name: /^Yaz — / }).click();
    await p.waitForTimeout(1500);
    show('T2 saved', await toasts(p));
    await clearFilters();
    await setSearch('r2 term');
    show('T3 journal row', await rowsText('r2 term'));
    show('T3b kvartal filter', await p.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text)).find((o) => /hamısı/.test(o[0] ?? ''))));
    await setSearch('');
    const tx = await exportFw('term');
    show('T4 export', { head: tx?.[0], row: (tx ?? []).filter((l) => /19\.10\.2026/.test(l)), normalSample: (tx ?? []).slice(1, 4) });
    await p.locator('a[href="/orchards"]').first().click();
    await p.waitForTimeout(1800);
    show('T5 land screen', await p.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => /bdülrəhim|BDÜLRƏHİM/.test(t)).slice(0, 12)));
  }
  show('ERR page errors', errors);
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`fw-r2-${width}.txt`);
}
