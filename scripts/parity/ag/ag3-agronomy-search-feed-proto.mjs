// Group AG inventory AG3 (search and the observation feed; map `wiki/prototype/Agronomy Logic.md` §5 search, §10), live
// on the prototype at one width: the search box, its icon, input and × with styles, the no-hit line, queries the map did
// not run (status «iş qeydində», an unknown priority, sort, product, unit, dose, ISO date, upper case with İ / I), Tab,
// Escape, the query across an orchard switch and a view change; the feed card, head, rows with styles, its cap of 8,
// storage order and the statuses it skips. States the owner data lacks are injected into the throw-away context's copy
// (never the real data): AQ-003 + a «gözləyir» line Sİ-901 («iş qeydində»), AQ-005 priority 'xyz', and observation lines
// on Quba Bağı put first in `fwList`: Sİ-911 .. Sİ-915 «tamamlandı» (Sİ-913 without a result), Sİ-916 «gözləyir»,
// Sİ-917 «ləğv».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ag/ag3-agronomy-search-feed-proto.mjs [width] > scripts/parity/ag/out/ag3-agronomy-search-feed-proto-<width>.txt
import { chromium, LOGINS, openAs, nav, farm, show, wait } from '../s3-lf/lf-lib.mjs';
import { defS, inject } from './ag-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const PH = 'Tövsiyə axtar: AQ-№, hədəf, preparat, kvartal, status…';

/** The search box parts, the no-hit line, the card ids, the head. */
const search = (p) =>
  p.evaluate((ph) => {
    const v = __view();
    const input = [...v.querySelectorAll('input')].find((i) => i.placeholder === ph);
    const box = input?.parentElement;
    const none = [...v.querySelectorAll('div')].filter((d) => d.innerText.trim() === 'Uyğun tövsiyə tapılmadı.').at(-1);
    return {
      value: input ? input.value : null,
      box: __S(box), icon: __S(box?.querySelector('svg')), input: __S(input),
      x: __S(box ? [...box.querySelectorAll('button')].find((b) => b.innerText.trim() === '×') : null),
      none: __S(none),
      ids: [...v.querySelectorAll('span.tnum')].filter((s) => /^AQ-/.test(s.innerText.trim())).map((s) => s.innerText.trim()),
      head: v.firstElementChild.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(1, 3),
    };
  }, PH);

/** The feed card: box, head, head icon and sub, rows with their two lines. */
const feed = (p) =>
  p.evaluate(() => {
    const v = __view();
    const card = [...v.querySelectorAll('div')].find((d) => (d.firstElementChild?.textContent || '').trim().startsWith('Müşahidə lenti'));
    if (!card) return null;
    const head = card.firstElementChild;
    const rows = [...card.children].slice(1);
    return {
      card: __S(card), head: __S(head), icon: __S(head.querySelector('svg')), sub: __S(head.querySelector('span')),
      n: rows.length,
      rows: rows.map((r, i) => (i < 2 ? { row: __S(r), meta: __S(r.querySelector('span')), res: __S(r.lastElementChild) } : r.innerText.trim().replace(/\n/g, ' | '))),
    };
  });

const INJECT = `
  const t = new Date(); const dmy = String(t.getDate()).padStart(2,'0') + '.' + String(t.getMonth()+1).padStart(2,'0') + '.' + t.getFullYear();
  const base = d.fwList.find((w) => w.docNo === 'Sİ-064');
  const obs = (n, status, actual) => ({ ...JSON.parse(JSON.stringify(base)), id: 'inj-o' + n, docNo: 'Sİ-' + (910 + n), status, date: dmy, actual, agId: undefined });
  const work = { ...JSON.parse(JSON.stringify(d.fwList.find((w) => w.docNo === 'Sİ-073'))), id: 'inj-1', docNo: 'Sİ-901', status: 'gözləyir', date: dmy, agId: 'ag1783426067622', mats: [] };
  delete work.obs;
  d.fwList.unshift(obs(1, 'tamamlandı', 'inj nəticə 1'), obs(2, 'tamamlandı', 'inj nəticə 2'), obs(3, 'tamamlandı', ''), obs(4, 'yarımçıq', 'inj nəticə 4'), obs(5, 'tamamlandı', 'inj nəticə 5'), obs(6, 'gözləyir', 'inj gözləyir'), obs(7, 'ləğv', 'inj ləğv'), work);
  d.userAgroTasks = d.userAgroTasks.map((x) => (x.id === 'ag1783433370896' ? { ...x, prio: 'xyz' } : x));
  return { base: !!base, obsBase: !!base?.obs };
`;

try {
  await step('S owner data', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await nav(p, width, 'Aqronomluq');
    await defS(p);
    show('S empty query', await search(p));
    show('F Quba feed', await feed(p));
    const box = p.getByPlaceholder(PH);
    await box.fill('zzz'); await wait(p, 300);
    show('S zzz', await search(p));
    await box.fill('   '); await wait(p, 300);
    show('S spaces only', await search(p));
    await box.fill('AQ-00'); await wait(p, 300);
    show('S AQ-00', await search(p));
    await box.focus(); await p.keyboard.press('Tab');
    show('T Tab from input', await p.evaluate(() => { const a = document.activeElement; return `${a.tagName} ${(a.innerText || a.placeholder || '').trim().slice(0, 30)}`; }));
    await box.focus(); await p.keyboard.press('Escape'); await wait(p, 300);
    show('E Escape in input', (await search(p)).value);
    await farm(p, width, 'QA-SEZON'); await defS(p);
    show('O after orchard switch', await search(p));
    await nav(p, width, 'Sahə işləri'); await nav(p, width, 'Aqronomluq'); await defS(p);
    show('O after view change', await search(p));
    await farm(p, width, 'Bütün bağlar'); await defS(p);
    for (const q of ['QA-S Regina', 'Gilas', 'q/100L', '250', '2026-10-28', 'MONILIOZ', 'AÇIQ', 'İCRA', 'Zaur', 'Kuleksiz', 'gözləyir', 'tamamlandı', 'Sİ-073', 'adi', 'AQ']) {
      await box.fill(q); await wait(p, 300);
      const r = await search(p);
      show(`Q «${q}»`, { ids: r.ids, none: !!r.none, head: r.head });
    }
    await box.fill('AQ-008'); await wait(p, 300);
    await p.locator('main button', { hasText: /^×$/ }).first().click(); await wait(p, 300);
    show('X after ×', { value: (await search(p)).value, focus: await p.evaluate(() => document.activeElement.tagName) });
    show('F Bütün bağlar feed', await feed(p));
    await p.context().close();
  });
  await step('I injected', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await defS(p);
    show('I inject', await inject(p, INJECT));
    await nav(p, width, 'Aqronomluq');
    await defS(p);
    show('I Quba feed', await feed(p));
    const box = p.getByPlaceholder(PH);
    for (const q of ['iş qeydində', 'xyz', 'Sİ-901']) {
      await box.fill(q); await wait(p, 300);
      const r = await search(p);
      show(`I Q «${q}»`, { ids: r.ids, none: !!r.none });
    }
    await farm(p, width, 'Bütün bağlar'); await defS(p);
    show('I Bütün bağlar feed', await feed(p));
    await p.context().close();
  });
  await step('R qa-baxis (read-only role)', async () => {
    const p = await openAs(browser, width, LOGINS.qaBaxis);
    if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); await p.locator('.agri-nav', { hasText: 'Aqronomluq' }).click(); await wait(p, 900); }
    else await nav(p, width, 'Aqronomluq');
    await defS(p);
    await p.getByPlaceholder(PH).fill('Unlu'); await wait(p, 300);
    show('R qa-baxis search', await search(p));
    show('R qa-baxis feed', await feed(p));
    await p.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
