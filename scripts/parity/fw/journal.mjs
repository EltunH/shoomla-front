// M2 Sahə işləri: module shell + work journal (filters, rows, empty state, export entry, roles) on the prototype.
// Map: wiki/prototype/Field Work Journal Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/journal.mjs proto [width] [email]
//   email (optional) logs in as another prototype user, e.g. aqronom@agroshefa.az (Aqronom), resad@agroshefa.az (Operator).
// Read-only: never clicks Tamamla / cancel / download; opens and closes the export drawer only.
import { readFileSync } from 'node:fs';
import { chromium, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';
import { PROTO_URL } from '../proto.mjs';

const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? '';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function open() {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const path = process.env.SHOOMLA_OWNER_DATA;
  if (path) {
    const data = JSON.parse(readFileSync(path, 'utf8'));
    if (process.argv.includes('pending')) {
      // In-memory copy only (the owner file is not written): the owner data has no «gözləyir» entry, so add three
      // probes cloned from Sİ-074: today, an old one (01.01.2026, outside the default range) and a piece-pay one.
      let u = data['agriUserData.v1']; const str = typeof u === 'string'; if (str) u = JSON.parse(u);
      const src = u.fwList.find((e) => e.docNo === 'Sİ-074') ?? u.fwList[0];
      const t = new Date(); const dmy = `${String(t.getDate()).padStart(2, '0')}.${String(t.getMonth() + 1).padStart(2, '0')}.${t.getFullYear()}`;
      const base = { ...src, status: 'gözləyir', actual: '', diff: '—', mats: undefined, normaAlti: undefined, dozaKen: undefined, phiKen: undefined, phiDone: undefined, water: undefined, payMode: undefined, pieceSplit: undefined, pieceTreesRows: undefined };
      u.fwList = [
        { ...base, id: 'probe1', docNo: 'Sİ-997', date: dmy, plan: 'probe today', pay: [[4, 25]], workers: [{ who: 'Həmyəlidən gələnlər', count: 4, rate: 25 }], crew: 'Həmyəlidən gələnlər 4 nəfər', groupN: 2, wageShare: 50 },
        { ...base, id: 'probe2', docNo: 'Sİ-998', date: '01.01.2026', plan: 'probe old pending' },
        { ...base, id: 'probe3', docNo: 'Sİ-999', date: dmy, plan: 'probe piece', payMode: 'piece', pieceRate: 0.3, pieceUnit: 'ağac' },
        ...u.fwList,
      ];
      data['agriUserData.v1'] = str ? JSON.stringify(u) : u;
    }
    const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
    await context.addInitScript((seed) => {
      if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      sessionStorage.setItem('__seeded', '1');
    }, seed);
  }
  const p = await context.newPage();
  p.on('dialog', (d) => d.dismiss());
  await p.goto(PROTO_URL);
  if (email) await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

/** Journal card state: header, filter values, count chip, rows (first n), empty state. */
const journal = (p, n = 4) =>
  p.evaluate((n) => {
    const card = [...document.querySelectorAll('div')].find((d) => d.firstElementChild && /Sahə işləri jurnalı/.test(d.firstElementChild.innerText || '') && d.querySelector('table'));
    if (!card) return null;
    const hdr = card.firstElementChild;
    const sel = [...hdr.querySelectorAll('select')].map((s) => ({ v: s.value, opts: [...s.options].length, first: s.options[0]?.text }));
    const inputs = [...hdr.querySelectorAll('input')].map((i) => `${i.type}=${i.value}|${i.placeholder}`);
    const chips = [...hdr.querySelectorAll('span')].filter((s) => /qeyd$|tərsdir/.test(s.innerText.trim())).map((s) => s.innerText.trim());
    const clear = [...hdr.querySelectorAll('button')].map((b) => b.innerText.trim());
    const rows = [...card.querySelectorAll('tbody tr')];
    const cs = (e) => (e ? getComputedStyle(e) : null);
    const rowInfo = rows.slice(0, n).map((r) => {
      const td = [...r.children];
      const badge = td[6]?.querySelector('span');
      return {
        cells: td.slice(0, 7).map((c) => c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | ')),
        badge: badge ? `${badge.innerText} ${cs(badge).backgroundColor} ${cs(badge).color}` : null,
        acts: [...td[7].querySelectorAll('button')].map((b) => b.innerText.trim() || b.title),
        bg: cs(r).backgroundColor,
        op: cs(r).opacity,
      };
    });
    const empty = [...card.querySelectorAll('div')].find((c) => c.firstElementChild?.tagName === 'I' && /Seçilmiş aralıqda qeyd yoxdur/.test(c.innerText || '') && c.innerText.length < 80) ??
      [...card.querySelectorAll('div')].filter((c) => /^Seçilmiş aralıqda qeyd yoxdur/.test((c.innerText || '').trim())).at(-1)?.parentElement;
    return { inputs, sel, chips, clear, rowCount: rows.length, rows: rowInfo, empty: empty ? empty.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null };
  }, n);

const selects = (p) => p.locator('select').filter({ has: p.locator('option', { hasText: /Bütün (kvartallar|statuslar|iş qrupları)/ }) });

try {
  const p = await open();
  await protoNav(p, width, 'Sahə işləri');
  await p.waitForTimeout(800);
  show('H1 page head', await p.evaluate(() => {
    const h = [...document.querySelectorAll('div')].find((d) => d.innerText.trim() === 'Sahə işləri' && getComputedStyle(d).fontSize === '22px');
    const head = h?.parentElement?.parentElement;
    return head ? { title: h.innerText, sub: h.nextElementSibling?.innerText, buttons: [...head.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => `${b.innerText.trim()}|${b.title}`) } : null;
  }));
  show('H2 tabs', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(Jurnal|Davamiyyət tabeli)$/.test(b.innerText.trim())).map((b) => { const c = getComputedStyle(b); return `${b.innerText} ${c.backgroundColor} ${c.color} ${c.fontSize}/${c.fontWeight} ${c.padding}`; })));
  show('H3 read-only banner', await p.evaluate(() => [...document.querySelectorAll('span')].map((s) => s.innerText).find((t) => /rolunuz yalnız baxışdır/.test(t)) ?? null));
  show('J1 default', await journal(p, 6));
  // table layout and sticky column
  show('J2 table', await p.evaluate(() => {
    const t = [...document.querySelectorAll('table')].find((x) => /Tarix \/ Sənəd/i.test(x.innerText));
    if (!t) return null;
    const sc = t.parentElement; const th = t.querySelector('th:last-child'); const r = th.getBoundingClientRect();
    return { scroller: Math.round(sc.getBoundingClientRect().width), scrollW: sc.scrollWidth, table: Math.round(t.getBoundingClientRect().width), lastThX: Math.round(r.x), lastThW: Math.round(r.width), lastThPos: getComputedStyle(th).position, docScrollW: document.documentElement.scrollWidth, vw: innerWidth };
  }));
  await p.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => /Tarix \/ Sənəd/i.test(x.innerText)); t.parentElement.scrollLeft = 400; });
  await p.waitForTimeout(200);
  show('J3 after scrollLeft 400: last th x', await p.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => /Tarix \/ Sənəd/i.test(x.innerText)); return Math.round(t.querySelector('th:last-child').getBoundingClientRect().x); }));
  await p.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => /Tarix \/ Sənəd/i.test(x.innerText)); t.parentElement.scrollLeft = 0; });
  // filters
  const [kvSel, stSel, grpSel] = [selects(p).nth(0), selects(p).nth(1), selects(p).nth(2)];
  show('F0 options', await p.evaluate(() => [...document.querySelectorAll('select')].filter((s) => /Bütün (kvartallar|statuslar|iş qrupları)/.test(s.options[0]?.text)).map((s) => [...s.options].map((o) => `${o.value}=${o.text}`))));
  for (const v of ['gözləyir', 'tamamlandı', 'yarımçıq', '__norm', '__doza', '__phi', 'ləğv']) {
    await stSel.selectOption(v); await p.waitForTimeout(300);
    const j = await journal(p, 2); show(`F1 status ${v}`, { chips: j.chips, rows: j.rowCount, first: j.rows, empty: j.empty });
  }
  await stSel.selectOption(''); await p.waitForTimeout(200);
  for (const v of ['adi', 'su', 'dg']) {
    await grpSel.selectOption(v); await p.waitForTimeout(300);
    const j = await journal(p, 1); show(`F2 group ${v}`, { chips: j.chips, rows: j.rowCount, first: j.rows[0]?.cells.slice(0, 2) });
  }
  await grpSel.selectOption(''); await p.waitForTimeout(200);
  const kvOpt = await kvSel.evaluate((s) => s.options[1]?.value);
  if (kvOpt) { await kvSel.selectOption(kvOpt); await p.waitForTimeout(300); const j = await journal(p, 1); show(`F3 kvartal ${kvOpt}`, { chips: j.chips, rows: j.rowCount }); await kvSel.selectOption(''); }
  const q = p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…');
  await q.pressSequentially('Sİ-00', { delay: 30 }); await p.waitForTimeout(300);
  show('F4 search «Sİ-00» (typed)', { chips: (await journal(p, 1)).chips });
  await q.fill('ZZZQQQ'); await p.waitForTimeout(300);
  show('F5 search no hit', await journal(p, 1));
  await q.fill(''); await p.waitForTimeout(200);
  const dates = p.locator('input.agri-dinp[type="date"]');
  await dates.nth(0).fill('2026-12-01'); await dates.nth(1).fill('2026-01-01'); await p.waitForTimeout(400);
  show('F6 reversed range', await journal(p, 1));
  await p.getByRole('button', { name: 'Filtri təmizlə' }).click().catch(() => {}); await p.waitForTimeout(400);
  show('F7 after «Filtri təmizlə»', await journal(p, 1));
  await dates.nth(0).fill('2000-01-01'); await dates.nth(1).fill('2000-01-31'); await p.waitForTimeout(300);
  show('F8 range with no rows', (await journal(p, 0)).empty);
  await p.getByRole('button', { name: 'Təmizlə', exact: true }).click().catch(() => {}); await p.waitForTimeout(300);
  show('F9 after «Təmizlə»', { inputs: (await journal(p, 0)).inputs, chips: (await journal(p, 0)).chips, rows: (await journal(p, 0)).rowCount });
  // export drawer entry
  const ex = p.getByRole('button', { name: 'İxrac' }).first();
  if (await ex.count()) {
    await ex.click(); await p.waitForTimeout(600);
    show('E1 export drawer', await p.evaluate(() => { const s = [...document.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === 'fw')); if (!s) return null; const box = s.closest('div').parentElement; return { value: s.value, opts: [...s.options].map((o) => o.value), text: box.innerText.split('\n').map((t) => t.trim()).filter(Boolean) }; }));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const still = await p.evaluate(() => !![...document.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === 'fw')));
    show('E2 export open after Escape', still);
    if (still) { await p.getByRole('button', { name: /^Ləğv( et)?$/ }).last().click().catch(() => {}); await p.waitForTimeout(300); }
  }
  // all farms
  await protoFarm(p, 'Bütün bağlar').catch((e) => show('A0 farm switch failed', String(e).slice(0, 120)));
  const ja = await journal(p, 3);
  show('A1 Bütün bağlar', ja && { chips: ja.chips, rows: ja.rowCount, kvOpts: ja.sel[0]?.opts, first: ja.rows.map((r) => r.cells.slice(0, 3)) });
  for (const v of ['gözləyir', 'yarımçıq', '__norm', '__doza', '__phi']) {
    await stSel.selectOption(v); await p.waitForTimeout(300);
    const j = await journal(p, 2); show(`A2 all farms status ${v}`, { chips: j.chips, rows: j.rowCount, first: j.rows });
  }
  await stSel.selectOption(''); await p.waitForTimeout(200);
  for (const v of ['Sİ-08', 'sİ-08', 'si-08', 'SI-08', 'budama']) {
    await q.fill(v); await p.waitForTimeout(300); show(`A3 search «${v}»`, (await journal(p, 0)).chips);
  }
  await q.fill('');
  const tips = await p.evaluate(() => [...document.querySelectorAll('tbody span[title], tbody button[title]')].map((e) => `${e.innerText.trim()}: ${e.title}`).filter((t) => /norma|doza|PHI/.test(t)).slice(0, 4));
  show('A4 chip tooltips', tips);
} finally {
  await browser.close();
}
