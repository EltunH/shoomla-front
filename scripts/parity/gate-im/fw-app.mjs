// Gate IM round 1: the field-work journal import on the app (MSW): edge rows, a save, then its cross-module effects
// (journal rows, detail, the `fw` export file, the attendance sheet, the finance labour / maya pages).
// Usage: node scripts/parity/gate-im/fw-app.mjs [width] [email]   (app on :5173; writes out/fw-app-{width}-{user}.txt)
import { appModal, chromium, flush, keepFile, nav, openApp, readDownload, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const user = email.split('@')[0];
const browser = await chromium.launch();
const p = await openApp(browser, '/field-work', width, 900, email);
await p.locator('main h1').first().waitFor();
await p.waitForTimeout(900);
const errors = [];
p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
const dlg = () => p.locator('[role="dialog"]').last();
const isOpen = async () => (await p.locator('[role="dialog"]').count()) > 0;
const paste = async (text) => { await dlg().locator('textarea').fill(text); await p.waitForTimeout(1100); };
const HEAD = 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd';
const brief = async () => { const m = await appModal(p); return m && { counts: m.counts, rows: m.rows, save: m.save, map: m.map }; };

try {
  const hasImport = (await p.getByRole('button', { name: 'İmport', exact: true }).count()) > 0;
  show('H buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Yeni iş qeydi)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; })));
  if (!hasImport) throw new Error('no İmport for this user');
  await p.getByRole('button', { name: 'İmport', exact: true }).click();
  await p.waitForTimeout(400);
  // Edge rows the builder's table does not list.
  await paste([
    HEAD,
    '29.02.2028;Ot biçini;;;;;leap',
    '29.02.2027;Ot biçini;;;;;not leap',
    '1.9.2026;Ot biçini;;;;;short dmy',
    '01/09/2026;Ot biçini;;;;;slash',
    '2026-09-01;Ot biçini;;;;;iso same day',
    '02.09.2026;Ot biçini;;;0;0;zeros',
    '03.09.2026;Ot biçini;;;1,0;;count 1,0',
    '04.09.2026;Ot biçini;;;-1;;neg count',
    '05.09.2026;Ot biçini;;;;1 000,5;spaced qty',
    '06.09.2026;OT BİÇİNİ;;;;;caps task',
    '07.09.2026;Scouting;Alma bağı · 1-ci kvartal;;;abc;scout abc',
    '08.09.2026;Ot biçini;ALMA BAĞI · 1-Cİ KVARTAL;;;;caps kv',
    '09.09.2026;Ot biçini;1-ci kvartal;;;;label only',
    '10.09.2026;Ot biçini;Kvartal;;;;term only',
    '01.01.2101;Ot biçini;;;;;2101',
    '31.12.2100;Ot biçini;;;;;2100',
  ].join('\n'));
  show('E1 edge rows', await brief());
  // A valid save set: no kvartal, a harvest with a kvartal, an irrigation with a decimal, an observation.
  const SAVE = [
    HEAD,
    '11.09.2026;Ot biçini;;;;;',
    '12.09.2026;Məhsul yığımı;Alma bağı · 2-ci kvartal;Gate briqada;2;50;gate harvest',
    '13.09.2026;Suvarma;Alma bağı · 1-ci kvartal;;;2,5;gate su',
    '14.09.2026;Scouting;Alma bağı · 1-ci kvartal;Gate baxan;1;7;gate scout',
    '15.09.2026;Dərmanlama;Alma bağı · 2-ci kvartal;Gate dərman;4;6;gate spray',
  ].join('\n');
  await paste(SAVE);
  show('S0 save set', await brief());
  const writes = [];
  p.on('request', (r) => { if (r.method() === 'POST' && /imports\/work-entries/.test(r.url()) && /"dryRun":false/.test(r.postData() ?? '')) writes.push(1); });
  await dlg().getByRole('button', { name: /^Yaz — / }).dblclick();
  await p.waitForTimeout(1500);
  show('S1 after save', { open: await isOpen(), writes: writes.length, toast: await toasts(p) });
  // Same file again.
  await p.getByRole('button', { name: 'İmport', exact: true }).click();
  await p.waitForTimeout(400);
  await paste(SAVE);
  show('S2 same file again', await brief());
  await dlg().getByRole('button', { name: 'Bağla', exact: true }).click();
  await p.waitForTimeout(300);

  // Journal: search «gate» and the «köhnə qeyd» line.
  const search = p.locator('main input[type=search]').first();
  const clearFilters = async () => {
    const b = p.locator('main button', { hasText: /Filtri təmizlə|^Təmizlə/ }).first();
    if (await b.count()) { await b.click(); await p.waitForTimeout(800); return true; }
    return false;
  };
  show('J00 filters before', await p.evaluate(() => [...document.querySelectorAll('main input, main select')].map((e) => `${e.type}:${e.value}`).slice(0, 8)));
  show('J01 cleared', await clearFilters());
  show('J02 filters after', await p.evaluate(() => [...document.querySelectorAll('main input, main select')].map((e) => `${e.type}:${e.value}`).slice(0, 8)));
  const journalRows = async (q) => {
    if (await search.count()) {
      for (let i = 0; i < 40 && !(await search.isEnabled()); i += 1) await p.waitForTimeout(250);
      show('J0 search enabled', await search.isEnabled());
      if (await search.isEnabled()) { await search.fill(q); await p.waitForTimeout(900); }
    }
    return p.evaluate(() => [...document.querySelectorAll('main tr, main [role="row"], main li')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /11\.09\.2026|12\.09\.2026|13\.09\.2026|14\.09\.2026|15\.09\.2026/.test(t)));
  };
  show('J1 journal rows (search gate)', await journalRows('gate'));
  show('J1a journal rows (search köhnə qeyd)', await journalRows('köhnə qeyd'));
  show('J1b count text', await p.evaluate(() => (document.querySelector('main')?.innerText.match(/\d+ \/ \d+ qeyd|\d+ qeyd/g) ?? []).slice(0, 4)));
  // Detail of the no-kvartal line.
  const cell = p.locator('main').getByText('11.09.2026').first();
  if (await cell.count()) {
    await cell.click();
    await p.waitForTimeout(900);
    show('J2 detail no-kvartal', await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40)));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  } else show('J2 detail no-kvartal', 'row not found');
  if (await search.isEnabled()) { await search.fill('gate'); await p.waitForTimeout(900); }
  const cell2 = p.locator('main').getByText('12.09.2026').first();
  if (await cell2.count()) {
    await cell2.click();
    await p.waitForTimeout(900);
    show('J3 detail harvest', await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40)));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  }
  if ((await search.count()) && (await search.isEnabled())) { await search.fill(''); await p.waitForTimeout(600); }
  // Kvartal filter after the import (the no-kvartal line).
  show('J4 kvartal filter options', await p.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text).slice(0, 12))));

  // `fw` export file.
  const dls = [];
  p.on('download', (d) => dls.push(d));
  await p.getByRole('button', { name: 'İxrac', exact: true }).click();
  await p.waitForTimeout(700);
  const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  show('X0 drawer', await drawer.evaluate((d) => { const s = d.querySelector('select'); return { type: s?.options[s.selectedIndex]?.text, texts: [...d.querySelectorAll('p')].map((x) => x.innerText.trim()).slice(0, 4) }; }).catch((e) => String(e).slice(0, 100)));
  await drawer.getByRole('button', { name: 'İxrac et' }).click();
  await p.waitForTimeout(1500);
  if (dls[0]) {
    const buf = await readDownload(dls[0]);
    keepFile(`fw-export-after-import-${width}-${user}.csv`, buf);
    const text = buf.toString('utf8');
    show('X1 fw export', { name: dls[0].suggestedFilename(), head: text.split('\r\n')[0], imported: text.split('\r\n').filter((l) => /1[1-5]\.09\.2026/.test(l)) });
  } else show('X1 fw export', { downloads: 0, toast: await toasts(p) });
  if (await drawer.count()) await p.keyboard.press('Escape');
  await p.waitForTimeout(400);

  // Attendance sheet tab.
  const tabel = p.locator('main').getByText('Davamiyyət tabeli', { exact: true }).first();
  if (await tabel.count()) {
    await tabel.click();
    await p.waitForTimeout(1200);
    show('T1 tabel', { text: await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').slice(0, 12)), hasGate: await p.evaluate(() => /Gate briqada|Gate dərman/.test(document.querySelector('main')?.innerText ?? '')) });
  } else show('T1 tabel', 'no tab');

  // Finance pages that read work entries: Məsrəf / Maya.
  // In-app navigation only: a page load would reset the MSW data and lose the import.
  const scan = async (tag) => {
    const txt = await p.evaluate(() => document.querySelector('main')?.innerText ?? '');
    const hits = txt.split(String.fromCharCode(10)).filter((line) => /Gate|gate|Sİ-03[3-7]|köhnə qeyd/.test(line)).slice(0, 6);
    show(tag, { h1: await p.evaluate(() => document.querySelector('main h1')?.innerText), hits, errorText: /Xəta baş verdi|Something went wrong/.test(txt) });
  };
  for (const module of ['Maliyyə', 'Aqronomluq', 'Xəbərdarlıqlar', 'İdarə paneli']) {
    const ok = await nav(p, module).then(() => true, () => false);
    if (!ok) { show(`F ${module}`, 'no nav link'); continue; }
    await scan(`F ${module}`);
    if (module === 'Maliyyə') {
      for (const name of ['Məsrəf', 'Maya']) {
        const tab = p.locator('main').getByText(name, { exact: true }).first();
        if (!(await tab.count())) { show(`F Maliyyə/${name}`, 'no tab'); continue; }
        await tab.click().catch(() => {});
        await p.waitForTimeout(1500);
        await scan(`F Maliyyə/${name}`);
      }
    }
  }
  show('ERR page errors', errors.slice(0, 10));
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`fw-app-${width}-${user}.txt`);
}
