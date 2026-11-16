// S3 F2c / F2d inventory drafts (owner Q138 a): which field-work plan drawer and complete dialog texts follow the
// prototype terminology toggle. Runs the prototype twice, base terms and `terminology {l2:'Parsel', l3:'Blok'}` (this
// page's storage only, never the owner file), on Quba Bağı. Seeds pending clones of owner entries in page storage
// (same idea as scripts/parity/fw/complete.mjs) plus one completed spraying with «QA-S İnsektisid Koraqen» (PHI 14 d,
// re-entry 12 d) on «Alma bağı · 1-ci kvartal» so the PHI and re-entry warnings are reachable.
// Opens: the plan drawer (picker list, sort list, bad rows, a second parcel line, piece pay) and the complete dialog of
// a harvest, a spraying with machine, an irrigation (+ fertigation), a piece-pay pruning, an observation and a
// measured entry. Dumps every visible text line, placeholder, title and option with kvartal / seksiya / parsel / blok.
// Nothing is saved: one fresh page per screen, closed without a save click.
// Maps: wiki/prototype/Field Work Drawer Logic.md, Field Work Complete Logic.md, Field Work Complete Materials Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-f2/term-proto-fieldwork.mjs [width] > out/term-proto-fieldwork-<width>.txt
import { chromium, openFin, finFarm } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const RX = /kvartal|seksiya|parsel|blok/i;
const browser = await chromium.launch();

// ---- seed (in-page storage only) ----
const STRIP = ['actual', 'actualQty', 'diff', 'sortSplit', 'water', 'machineHours', 'fuelL', 'normaAlti', 'dozaKen', 'agDiff', 'agNoRec', 'phiKen', 'doneKen', 'mats', 'cancelled', 'attendees', 'pieceQty', 'pieceSplit', 'pieceTreesCalc'];
function seed(u) {
  const byNo = (no) => u.fwList.find((w) => w.docNo === no);
  const clone = (no, n, patch) => {
    const w = { ...byNo(no) };
    for (const k of STRIP) delete w[k];
    return { ...w, id: `9${n}00000000000-0`, docNo: `Sİ-${n}`, status: 'gözləyir', date: '05.11.2026', groupId: Number(`9${n}00000000000`), groupN: 1, wageShare: undefined, ...patch };
  };
  const alma1 = { farm: 'f1', block: 'Alma bağı · 1-ci kvartal' };
  const spray = { ...byNo('Sİ-086'), ...alma1, id: '920900000000000-0', docNo: 'Sİ-209', groupId: 920900000000000, groupN: 1, date: '25.10.2026', status: 'tamamlandı' };
  const pend = [
    clone('Sİ-035', 201, { ...alma1, date: '26.10.2026', workers: [{ who: 'Həmyəlidən gələnlər', count: 4, rate: 25, monthly: false, gender: 'Kişi' }], pay: [[4, 25]], crew: 'Həmyəlidən gələnlər 4 nəfər', sort: '' }),
    clone('Sİ-058', 202, {}),
    clone('Sİ-068', 203, {}),
    clone('Sİ-074', 204, { ...alma1, date: '26.10.2026' }),
    clone('Sİ-036', 205, {}),
    clone('Sİ-038', 206, { planQty: 10 }),
  ];
  u.fwList = [...pend, spray, ...u.fwList];
  // Catalog rows are orchard-scoped (P:7642 `_catRows(key, farm)`): a Quba copy of the Koraqen row gives PHI / re-entry.
  const kor = u.userRegMats.find((r) => r.name === 'QA-S İnsektisid Koraqen');
  u.userRegMats = [...u.userRegMats, { ...kor, farm: 'f1' }];
}

/** Visible text lines (and placeholders, titles, options of visible selects) under `root` that carry a land word. */
const lines = (p, root) =>
  p.evaluate(
    ([src, root]) => {
      const rx = new RegExp(src, 'i');
      const seen = new Set();
      const out = [];
      const take = (s) => {
        const t = String(s ?? '').replace(/\s+/g, ' ').trim();
        if (t && rx.test(t) && t.length < 500 && !seen.has(t)) { seen.add(t); out.push(t); }
      };
      const base = root === 'drawer' ? document.querySelector('.agri-drawer-head')?.parentElement : root === 'modal' ? [...document.querySelectorAll('.agri-modal-card')].at(-1) : document.body;
      if (!base) return ['(root not open)'];
      for (const el of base.querySelectorAll('*')) {
        if (el.tagName === 'OPTION') { const s = el.closest('select'); if (s && s.offsetParent) take(`[option] ${el.text}`); continue; }
        if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
        for (const n of el.childNodes) if (n.nodeType === 3) take(n.textContent);
        if (el.placeholder) take(`[placeholder] ${el.placeholder}`);
        if (el.title) take(`[title] ${el.title}`);
        if (el.getAttribute('aria-label')) take(`[aria] ${el.getAttribute('aria-label')}`);
      }
      return out;
    },
    [RX.source, root],
  );
const settle = (p) => p.waitForTimeout(250); // one React re-render after a typed value (no element to wait for)
const dump = async (p, tag, root) => {
  console.log(`-- ${tag}`);
  for (const l of await lines(p, root)) console.log(l);
};

async function nav(p, label) {
  if (width < 820) {
    await p.locator('button:visible').first().click();
    await p.locator('.agri-nav', { hasText: label }).first().waitFor();
  }
  await p.locator('.agri-nav', { hasText: label }).first().click();
  await p.waitForLoadState('networkidle');
}

const MODES = [
  ['base', (u) => seed(u)],
  ['parsel-blok', (u) => { seed(u); u.terminology = { l2: 'Parsel', l3: 'Blok' }; }],
];

async function journal(mutate) {
  const p = await openFin(browser, width, { noNav: true, mutate });
  await finFarm(p, 'Quba Bağı');
  await nav(p, 'Sahə işləri');
  await p.getByText('Sİ-201').first().waitFor();
  return p;
}
/** The deepest row / card that holds the doc no. and a «Tamamla» button. */
async function openComplete(p, no) {
  const row = p.locator('tr, div').filter({ hasText: no }).filter({ has: p.getByRole('button', { name: 'Tamamla' }) }).last();
  await row.getByRole('button', { name: 'Tamamla' }).first().click();
  await p.locator('.agri-modal-card').last().waitFor();
}
const card = (p) => p.locator('.agri-modal-card').last();
async function fillPh(p, ph, v) {
  const f = card(p).getByPlaceholder(ph);
  if (!(await f.count())) { console.log(`(no field «${ph}»)`); return false; }
  await f.first().fill(v);
  await settle(p);
  return true;
}

async function screen(tag, mutate, name, go) {
  const p = await journal(mutate);
  console.log(`== ${tag} ${name}`);
  try { await go(p); } catch (e) { console.log(`(step failed: ${String(e.message).split('\n')[0]})`); }
  await p.context().close();
}

for (const [tag, mutate] of MODES) {
  await screen(tag, mutate, 'journal (term check)', (p) => dump(p, 'journal body', 'body'));
  // Mode check: the land list wraps its texts with T() (P:8829-8836), so «Parsel» shows there when the toggle took.
  await screen(tag, mutate, 'mode check (land list)', async (p) => {
    await nav(p, 'Bağlar & Torpaq');
    console.log(`land list lines with «Parsel»: ${(await lines(p, 'body')).filter((l) => /parsel/i.test(l)).slice(0, 3).join(' | ') || 'none'}`);
  });

  await screen(tag, mutate, 'plan drawer', async (p) => {
    await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
    await p.locator('.agri-drawer-head').waitFor();
    await dump(p, 'P1 open', 'drawer');
    const kv = p.getByPlaceholder(/(kvartal|parsel) axtar…/).first();
    await kv.click();
    await settle(p);
    await dump(p, 'P2 parcel picker focused', 'drawer');
    const opt = p.locator('[data-selbox] div[style*="absolute"] div').filter({ hasText: /bağı/ }).first();
    if (await opt.count()) { await opt.click(); await settle(p); }
    await dump(p, 'P3 parcel picked', 'drawer');
    const sortBtn = p.locator('.agri-drawer-body button').filter({ hasText: /Bütün sortlar/ }).first();
    if (await sortBtn.count()) {
      await sortBtn.click();
      await settle(p);
      await dump(p, 'P4 sort list open', 'drawer');
      await sortBtn.click().catch(() => {});
      await settle(p);
    } else console.log('(no sort button)');
    const rows = p.getByPlaceholder(/^cərgə — məs\. 1-10/).first();
    if (await rows.count()) {
      await rows.fill('10-5');
      await settle(p);
      await dump(p, 'P5 rows «10-5»', 'drawer');
      await rows.fill('');
    } else console.log('(no rows field)');
    await p.getByRole('button', { name: /(Kvartal|Parsel) əlavə et/ }).first().click();
    await settle(p);
    await dump(p, 'P6 second parcel line', 'drawer');
    const piece = p.getByRole('button', { name: /^İşə görə$/ }).first();
    if (await piece.count()) { await piece.click(); await settle(p); await dump(p, 'P7 piece pay', 'drawer'); }
    await p.keyboard.press('Escape');
  });

  await screen(tag, mutate, 'complete Sİ-201 harvest (PHI)', async (p) => {
    await openComplete(p, 'Sİ-201');
    await dump(p, 'C201 open', 'modal');
  });

  await screen(tag, mutate, 'complete Sİ-202 spraying with machine', async (p) => {
    await openComplete(p, 'Sİ-202');
    await dump(p, 'C202 open', 'modal');
    await fillPh(p, 'sərf', '1');
    await fillPh(p, 'məs. 4', '4');
    await fillPh(p, 'məs. 1000', '1000');
    await fillPh(p, 'məs. 6.5', '6,5');
    await fillPh(p, 'məs. 20', '5');
    await dump(p, 'C202 material 1, tanks 4, solution 1000, hours 6,5, fuel 5', 'modal');
  });

  await screen(tag, mutate, 'complete Sİ-203 irrigation', async (p) => {
    await openComplete(p, 'Sİ-203');
    await dump(p, 'C203 open', 'modal');
    const fert = card(p).getByText('Suya gübrə / dərman qatılıb (fertiqasiya)');
    if (await fert.count()) { await fert.click(); await settle(p); await dump(p, 'C203 fertigation on', 'modal'); } else console.log('(no fertigation toggle)');
    await fillPh(p, 'sərf', '1');
    await dump(p, 'C203 fertigation material 1', 'modal');
  });

  await screen(tag, mutate, 'complete Sİ-204 pruning, piece pay (re-entry)', async (p) => {
    await openComplete(p, 'Sİ-204');
    await dump(p, 'C204 open', 'modal');
    if (await fillPh(p, 'məs. 250', '10')) {
      await fillPh(p, 'məs. 1-25 — yazsanız ağac sayı dəqiq olur', '1-999');
      await dump(p, 'C204 fact 10, rows «1-999»', 'modal');
    }
  });

  await screen(tag, mutate, 'complete Sİ-205 observation', async (p) => {
    await openComplete(p, 'Sİ-205');
    await dump(p, 'C205 open', 'modal');
  });

  await screen(tag, mutate, 'complete Sİ-206 measured', async (p) => {
    await openComplete(p, 'Sİ-206');
    await dump(p, 'C206 open', 'modal');
    await fillPh(p, 'məs. 250', '99999');
    await dump(p, 'C206 fact 99999', 'modal');
  });
}
await browser.close();
