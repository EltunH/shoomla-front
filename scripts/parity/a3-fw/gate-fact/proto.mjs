// Gate FW-02 / FW-03 (journal FAKT cell), prototype side. Seeds pending clones like scripts/parity/fw/complete.mjs,
// completes them through the real complete dialog and reads the journal FAKT cell, the text search, the detail fact box.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-fact/proto.mjs [width]
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
const byNo = (no) => u.fwList.find((w) => w.docNo === no);
const strip = ({ actual, actualQty, diff, sortSplit, water, machineHours, fuelL, normaAlti, dozaKen, agDiff, agNoRec, phiKen, doneKen, mats, cancelled, attendees, pieceQty, pieceSplit, pieceTreesCalc, ...w }) => w;
const clone = (no, n, patch) => ({ ...strip(byNo(no)), id: `9${n}00000000000-0`, docNo: `Sİ-${n}`, status: 'gözləyir', date: '05.11.2026', groupId: Number(`9${n}00000000000`), groupN: 1, wageShare: undefined, ...patch });
const harvestPatch = { workers: [{ who: 'Həmyəlidən gələnlər', count: 4, rate: 25, monthly: false, gender: 'Kişi' }], pay: [[4, 25]], crew: 'Həmyəlidən gələnlər 4 nəfər', sort: '' };
u.fwList = [
  clone('Sİ-035', 201, harvestPatch),
  clone('Sİ-058', 202, {}),
  clone('Sİ-036', 205, {}),
  clone('Sİ-038', 206, { planQty: 10 }),
  clone('Sİ-035', 207, harvestPatch),
  ...u.fwList,
];
show('owner fwList actual samples', u.fwList.filter((w) => /\(|·|Ləğv|materialsız/.test(w.actual ?? '')).map((w) => `${w.docNo} ${w.status} ${w.actual}`).slice(0, 30));
const tmp = join(tmpdir(), 'fw-gate-fact-seed.json');
writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
process.env.SHOOMLA_OWNER_DATA = tmp;
const { chromium, openProto, protoNav } = await import('../../a3-pl/gate/h.mjs');

const card = (p) => p.locator('.agri-modal-card').last();
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '130').map((e) => e.innerText.trim()).filter(Boolean));
const openC = async (p, no) => {
  await p.locator('tr', { hasText: no }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(500);
};
const fill = async (p, ph, v, nth = 0) => {
  await card(p).getByPlaceholder(ph).nth(nth).fill(v);
  await p.waitForTimeout(250);
};
const pickSort = async (p, i, text) => {
  const inp = card(p).getByPlaceholder('sort axtar…').nth(i);
  await inp.focus();
  await inp.fill(text ?? '');
  await p.waitForTimeout(300);
  const item = card(p).locator('[data-selbox] div[style*="cursor: pointer"]').first();
  const label = (await item.count()) ? (await item.innerText()).trim() : null;
  if (label) await item.click();
  await p.waitForTimeout(250);
  return label;
};
const taps = async (p) => {
  const tap = card(p).getByPlaceholder('işçi axtar…');
  for (let i = 0; i < (await tap.count()); i++) {
    await tap.nth(i).focus();
    await p.waitForTimeout(200);
    const it = card(p).locator('[data-selbox] div[style*="cursor: pointer"]').first();
    if (await it.count()) await it.click();
    await p.waitForTimeout(200);
  }
};
const reasons = async (p) => {
  // fill every visible empty «Səbəb *» input / textarea so soft gates do not block
  const els = card(p).locator('input[placeholder*="Səbəb"], textarea[placeholder*="Səbəb"], input[placeholder*="səbəb"], textarea[placeholder*="səbəb"]');
  for (let i = 0; i < (await els.count()); i++) {
    const e = els.nth(i);
    if ((await e.isVisible()) && !(await e.inputValue())) await e.fill('gate səbəb');
  }
  await p.waitForTimeout(200);
};
const noteInput = (p) => card(p).getByPlaceholder(/məs\. yağış düşdü|məs\. 2-ci seksiyada/);
const save = async (p, tag) => {
  await card(p).getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(400);
  show(`${tag} toasts`, await toasts(p));
  const open = await p.locator('.agri-modal-card').count();
  return open;
};
const factOf = (p, no) =>
  p.evaluate((no) => {
    const tr = [...document.querySelectorAll('tr')].find((r) => r.innerText.includes(no));
    if (!tr) return null;
    const table = tr.closest('table');
    const heads = [...table.rows[0].cells].map((h) => h.innerText.trim().toUpperCase());
    const fi = heads.findIndex((h) => h.includes('FAKT'));
    const c = tr.children[fi];
    const r = c.getBoundingClientRect();
    const cs = getComputedStyle(c);
    return { text: c.innerText, html: c.innerHTML.slice(0, 300), w: Math.round(r.width), h: Math.round(r.height), font: `${cs.fontSize} ${cs.fontWeight} ${cs.color}`, ws: cs.whiteSpace };
  }, no);

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Sahə işləri');
  await p.waitForTimeout(700);
  const clearBtn = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clearBtn.count()) await clearBtn.first().click();
  await p.waitForTimeout(400);

  // H: harvest with two sorts, decimal kg and a note
  await openC(p, 'Sİ-201');
  const s1 = await pickSort(p, 0, '');
  await fill(p, 'kq *', '1500');
  await card(p).getByRole('button', { name: '+ Sort əlavə et' }).click();
  await p.waitForTimeout(300);
  const items = [];
  const s2 = await pickSort(p, 1, '');
  await fill(p, 'kq *', '2500,5', 1);
  show('H sorts', { s1, s2, items });
  if (await noteInput(p).count()) await noteInput(p).first().fill('  Yaxşı keyfiyyət  ');
  await taps(p);
  await reasons(p);
  let still = await save(p, 'H save');
  if (still) show('H dialog text', (await card(p).innerText()).split('\n').filter((t) => /səbəb|seçin|Səbəb|tamamlan/i.test(t)).slice(0, 10));
  show('H fact Sİ-201', await factOf(p, 'Sİ-201'));

  // H2: harvest one sort, no note
  await openC(p, 'Sİ-207');
  await pickSort(p, 0, '');
  await fill(p, 'kq *', '700');
  await taps(p);
  await reasons(p);
  await save(p, 'H2 save');
  show('H2 fact Sİ-207', await factOf(p, 'Sİ-207'));

  // S: spraying completed without material + reason
  await openC(p, 'Sİ-202');
  const noMat = card(p).getByText('Materialsız tamamla');
  show('S noMat present', await noMat.count());
  if (await noMat.count()) {
    await noMat.click();
    await p.waitForTimeout(250);
    await fill(p, 'Səbəb — məs. dərman sifarişlə birbaşa sahəyə gəlib', 'Sifarişlə gəlib');
  }
  const qtyIn = card(p).getByPlaceholder('məs. 250');
  if (await qtyIn.count()) await qtyIn.first().fill('2');
  if (await noteInput(p).count()) await noteInput(p).first().fill('Külək zəif');
  await taps(p);
  await reasons(p);
  still = await save(p, 'S save');
  if (still) show('S dialog lines', (await card(p).innerText()).split('\n').slice(0, 80));
  show('S fact Sİ-202', await factOf(p, 'Sİ-202'));
  if (still) { await card(p).getByRole('button', { name: 'Bağla', exact: true }).click().catch(() => {}); await p.waitForTimeout(300); }

  // O: observation, empty note then a note
  await openC(p, 'Sİ-205');
  await taps(p);
  still = await save(p, 'O empty note');
  if (await noteInput(p).count()) await noteInput(p).first().fill('Yarpaq sağlam');
  still = await save(p, 'O note');
  show('O fact Sİ-205', await factOf(p, 'Sİ-205'));
  if (still) { await card(p).getByRole('button', { name: 'Bağla', exact: true }).click().catch(() => {}); await p.waitForTimeout(300); }

  // M: measured qty 0 (allowed: «heç nə görülməyibsə 0»), no note
  await openC(p, 'Sİ-206');
  await fill(p, 'məs. 250', '0');
  await taps(p);
  await reasons(p);
  still = await save(p, 'M qty 0');
  show('M fact Sİ-206', await factOf(p, 'Sİ-206'));
  if (still) { await card(p).getByRole('button', { name: 'Bağla', exact: true }).click().catch(() => {}); await p.waitForTimeout(300); }

  // Search over the FAKT text
  const q = p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…');
  const count = () => p.evaluate(() => [...document.querySelectorAll('tr')].filter((r) => /Sİ-\d+/.test(r.innerText) && r.offsetParent).length);
  for (const v of ['2500.5', '2500,5', '1500', '1 500', 'keyfiyyət', 'Ləğv', 'ləğv:', 'materialsız', 'Yarpaq', ' · ', 'kq (']) {
    await q.fill(v);
    await p.waitForTimeout(300);
    show(`Q «${v}»`, await count());
  }
  await q.fill('');
  await p.waitForTimeout(300);

  // Detail fact box of the harvest and a cancelled line
  for (const no of ['Sİ-201', 'Sİ-072', 'Sİ-202']) {
    await p.locator('tr', { hasText: no }).first().click();
    await p.waitForTimeout(500);
    const t = (await card(p).innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    const i = t.findIndex((x) => /Axşam: fakt/i.test(x));
    show(`D ${no} fact box`, t.slice(Math.max(0, i - 1), i + 3));
    await card(p).getByRole('button', { name: 'Bağla', exact: true }).first().click().catch(() => p.keyboard.press('Escape'));
    await p.waitForTimeout(300);
  }
  show('rows with FAKT', await p.evaluate(() => [...document.querySelectorAll('tr')].filter((r) => /Sİ-(07|20)\d/.test(r.innerText)).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 160))));
} finally {
  await browser.close();
}
