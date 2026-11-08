// Gate fieldwork-journal-range (round 1): old «gözləyir» lines and the journal date range, both sides.
// Prototype: owner data + in-memory pending probes (owner file not written): Sİ-998 Quba 01.01.2026 (old),
// Sİ-997 Quba today, Sİ-995 Quba today+5 (future), Sİ-996 QA-SEZON 01.02.2026 (old, second orchard).
// App: MSW seed as is.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//   scripts/parity/fw/gate-range/range.mjs <proto|app> [width] [scenario,...]
import { chromium, openProto, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const only = (process.argv[4] ?? '').split(',').filter(Boolean);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dmyOf = (d) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
const now = new Date();
const plus = (n) => { const d = new Date(now); d.setDate(d.getDate() + n); return d; };
const monthAgo = (() => { const d = new Date(now); d.setMonth(d.getMonth() - 1); return d; })();
const TODAY = iso(now), MONTH_AGO = iso(monthAgo), FROM20 = iso(plus(-20)), TO10 = iso(plus(10));

const mutate = (u) => {
  const src = u.fwList.find((e) => e.docNo === 'Sİ-074') ?? u.fwList[0];
  const src2 = u.fwList.find((e) => e.docNo === 'Sİ-095');
  const clean = { status: 'gözləyir', actual: '', diff: '—', mats: undefined, normaAlti: undefined, dozaKen: undefined, phiKen: undefined, phiDone: undefined, water: undefined, payMode: undefined, pieceSplit: undefined, pieceTreesRows: undefined, sortSplit: undefined, actualQty: undefined, groupN: undefined, wageShare: undefined };
  u.fwList = [
    { ...src, ...clean, id: 'probe8', docNo: 'Sİ-998', date: '01.01.2026', plan: 'probe old pending' },
    { ...src, ...clean, id: 'probe7', docNo: 'Sİ-997', date: dmyOf(now), plan: 'probe today pending' },
    { ...src, ...clean, id: 'probe5', docNo: 'Sİ-995', date: dmyOf(plus(5)), plan: 'probe future pending' },
    ...(src2 ? [{ ...src2, ...clean, id: 'probe6', docNo: 'Sİ-996', date: '01.02.2026', plan: 'probe old pending QA-SEZON' }] : []),
    ...u.fwList,
  ];
};

const card = (p) =>
  p.evaluate(() => {
    const c =
      [...document.querySelectorAll('section')].find((s) => /Sahə işləri jurnalı/.test(s.querySelector('h2')?.innerText ?? '')) ??
      [...document.querySelectorAll('div')].find((d) => d.firstElementChild && /Sahə işləri jurnalı/.test(d.firstElementChild.innerText || '') && d.querySelector('table'));
    if (!c) return { none: document.body.innerText.slice(0, 200) };
    const hdr = c.firstElementChild;
    const vis = (e) => e && e.getClientRects().length > 0;
    const rows = [...c.querySelectorAll('tbody tr')].map((r) => {
      const td = [...r.children];
      const [date, doc] = td[0].innerText.split('\n').map((t) => t.trim());
      return `${doc} ${date} ${td[6].innerText.split('\n')[0].trim()}`;
    });
    const chipEl = [...hdr.querySelectorAll('span')].find((s) => / qeyd$/.test(s.innerText.trim()));
    const r = chipEl?.getBoundingClientRect();
    return {
      dates: [...hdr.querySelectorAll('input[type=date]')].map((i) => i.value),
      selects: [...hdr.querySelectorAll('select')].map((s) => s.value),
      chip: chipEl ? chipEl.innerText.trim() : null,
      chipBox: r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null,
      reversed: [...hdr.querySelectorAll('span')].some((s) => /tərsdir/.test(s.innerText)),
      clearBtn: [...hdr.querySelectorAll('button')].some((b) => vis(b) && b.innerText.trim() === 'Təmizlə'),
      empty: /Seçilmiş aralıqda qeyd yoxdur/.test(c.innerText),
      n: rows.length,
      pending: rows.filter((x) => / (gözləyir|Gözləyir)$/.test(x)),
      rows,
      docW: document.documentElement.scrollWidth,
    };
  });

const brief = async (p, tag) => {
  await p.waitForTimeout(side === 'app' ? 900 : 400);
  const c = await card(p);
  show(tag, { dates: c.dates, sel: c.selects, chip: c.chip, rev: c.reversed, clear: c.clearBtn, empty: c.empty, n: c.n, pending: c.pending, docW: c.docW, chipBox: c.chipBox });
  return c;
};
const dateIn = (p, n) => p.locator('input[type=date]').nth(n);
const setDate = async (p, n, v) => { await dateIn(p, n).fill(v); };
/** Types the date by hand: focus the month segment (en-US mm/dd/yyyy) and type the digits. */
const typeDate = async (p, n, v) => {
  const [y, m, d] = v.split('-');
  const box = await dateIn(p, n).boundingBox();
  await p.mouse.click(box.x + 14, box.y + box.height / 2);
  await p.keyboard.type(`${m}${d}${y}`, { delay: 60 });
  await p.keyboard.press('Tab');
};
const sel = (p, n) => p.locator('select').filter({ has: p.locator('option', { hasText: /Bütün (kvartallar|statuslar|iş qrupları)/ }) }).nth(n);
const clear = (p) => p.getByRole('button', { name: 'Təmizlə', exact: true }).click();
async function farm(p, name) {
  if (side === 'proto') return protoFarm(p, name);
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await p.waitForTimeout(1200);
}
const FARM2 = side === 'proto' ? 'QA-SEZON' : 'Şamaxı Bağı';
const PENDING = side === 'proto' ? 'gözləyir' : 'PENDING';

const browser = await chromium.launch();
async function fresh() {
  if (side === 'app') {
    const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
    await p.waitForTimeout(1200);
    return p;
  }
  const p = await openProto(browser, width, { mutate, noNav: true });
  p.on('dialog', (d) => d.dismiss());
  await protoNav(p, width, 'Sahə işləri');
  return p;
}
const run = (name) => only.length === 0 || only.includes(name);
show('dates', { TODAY, MONTH_AGO, FROM20, TO10 });
try {
  if (run('D')) {
    const p = await fresh();
    await brief(p, 'D1 default');
    show('D1 rows', (await card(p)).rows.slice(0, 14));
    await sel(p, 1).selectOption(PENDING);
    await brief(p, 'D2 default + status gözləyir');
    await sel(p, 1).selectOption('');
    await p.context().close();
  }
  if (run('K')) {
    // kvartal of the old pending line, default range, then with a changed date
    const q = await fresh();
    const oldRow = await q.locator('tbody tr').filter({ hasText: side === 'proto' ? 'Sİ-998' : 'Sİ-025' }).first();
    const kv = (await oldRow.locator('td').nth(2).innerText()).split('\n')[0].trim();
    await sel(q, 0).selectOption({ label: kv });
    await brief(q, `K1 default + kvartal «${kv}»`);
    await sel(q, 1).selectOption(PENDING);
    await brief(q, 'K2 default + kvartal + gözləyir');
    await setDate(q, 0, FROM20);
    await brief(q, 'K3 + from changed');
    await q.context().close();
  }
  if (run('F')) {
    const p = await fresh();
    await setDate(p, 0, FROM20);
    await brief(p, `F1 from ${FROM20}`);
    await sel(p, 1).selectOption(PENDING);
    await brief(p, 'F2 from changed + status gözləyir');
    await sel(p, 1).selectOption('');
    await setDate(p, 0, MONTH_AGO);
    await brief(p, `F3 from set back to the default ${MONTH_AGO}`);
    await p.context().close();
  }
  if (run('T')) {
    const p = await fresh();
    await setDate(p, 1, TO10);
    await brief(p, `T1 to ${TO10}`);
    await setDate(p, 1, TODAY);
    await brief(p, `T2 to set back to ${TODAY}`);
    await p.context().close();
  }
  if (run('R')) {
    const p = await fresh();
    await setDate(p, 0, '2026-12-01');
    await setDate(p, 1, '2026-01-01');
    await brief(p, 'R1 reversed 2026-12-01 → 2026-01-01');
    await p.context().close();
  }
  if (run('H')) {
    const p = await fresh();
    await typeDate(p, 0, MONTH_AGO);
    await brief(p, `H1 from typed by hand = default ${MONTH_AGO}`);
    await p.context().close();
    const q = await fresh();
    await typeDate(q, 1, TODAY);
    await brief(q, `H2 to typed by hand = default ${TODAY}`);
    await q.context().close();
    const r = await fresh();
    await setDate(r, 0, MONTH_AGO);
    await brief(r, 'H3 from fill() with the same default value');
    await r.context().close();
  }
  if (run('C')) {
    const p = await fresh();
    await clear(p);
    await brief(p, 'C1 Təmizlə');
    await setDate(p, 0, FROM20);
    await brief(p, 'C2 after Təmizlə, from set');
    await p.context().close();
  }
  if (run('E')) {
    const p = await fresh();
    await setDate(p, 0, '');
    await brief(p, 'E1 from emptied (to stays today)');
    await setDate(p, 1, '');
    await brief(p, 'E2 both emptied');
    await p.context().close();
  }
  if (run('A')) {
    const p = await fresh();
    await farm(p, 'Bütün bağlar');
    await brief(p, 'A1 Bütün bağlar default');
    await setDate(p, 0, FROM20);
    await brief(p, 'A2 Bütün bağlar from changed');
    await farm(p, 'Quba Bağı');
    await brief(p, 'A3 switch to Quba (dates changed)');
    await farm(p, FARM2);
    await brief(p, `A4 switch to ${FARM2} (dates changed)`);
    await p.context().close();
  }
  if (run('S')) {
    const p = await fresh();
    await farm(p, FARM2);
    await brief(p, `S1 switch to ${FARM2}, dates untouched`);
    await farm(p, 'Bütün bağlar');
    await brief(p, 'S2 Bütün bağlar, dates untouched');
    await p.context().close();
  }
  if (run('N')) {
    // leave the module and come back (prototype `fwFrom` lives in the page state, P:6973)
    const p = await fresh();
    await setDate(p, 0, FROM20);
    await sel(p, 1).selectOption(PENDING);
    await brief(p, 'N1 from changed + status gözləyir');
    if (side === 'proto') {
      await protoNav(p, width, 'Əkmələr & Mövsümlər');
      await protoNav(p, width, 'Sahə işləri');
    } else {
      if (width < 960) { await p.getByRole('button', { name: /menyu|Menyu|naviq/i }).first().click().catch(() => {}); await p.waitForTimeout(400); }
      await p.getByRole('link', { name: 'Əkmələr' }).first().click();
      await p.waitForTimeout(800);
      if (width < 960) { await p.getByRole('button', { name: /menyu|Menyu|naviq/i }).first().click().catch(() => {}); await p.waitForTimeout(400); }
      await p.getByRole('link', { name: 'Sahə işləri' }).first().click();
    }
    await brief(p, 'N2 back after another module');
    await p.context().close();
  }
} finally {
  await browser.close();
}
