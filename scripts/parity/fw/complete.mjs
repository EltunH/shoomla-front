// M2 Sahə işləri: the complete dialog «İşi tamamla — axşam faktı» on the prototype.
// Maps: wiki/prototype/Field Work Complete Logic.md (+ Field Work Complete Materials Logic.md, Field Work Complete Pay Logic.md).
// The owner export has no pending entry, so this script clones six owner entries of Quba Bağı (f1) as «gözləyir»
// (Sİ-201..Sİ-206: harvest, spraying with machine + driver, irrigation, piece pay, observation, measured with plan qty)
// into a copy of the export in the OS temp dir, then opens the prototype on that copy.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/complete.mjs [width] [finalize]
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const width = Number(process.argv[2] ?? 1280);
const doFinalize = process.argv[3] === 'finalize';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

// ---- seed: pending clones ----
const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
const byNo = (no) => u.fwList.find((w) => w.docNo === no);
const strip = ({ actual, actualQty, diff, sortSplit, water, machineHours, fuelL, normaAlti, dozaKen, agDiff, agNoRec, phiKen, doneKen, mats, cancelled, attendees, pieceQty, pieceSplit, pieceTreesCalc, ...w }) => w;
const clone = (no, n, patch) => ({ ...strip(byNo(no)), id: `9${n}00000000000-0`, docNo: `Sİ-${n}`, status: 'gözləyir', date: '05.11.2026', groupId: Number(`9${n}00000000000`), groupN: 1, wageShare: undefined, ...patch });
const pend = [
  clone('Sİ-035', 201, { workers: [{ who: 'Həmyəlidən gələnlər', count: 4, rate: 25, monthly: false, gender: 'Kişi' }], pay: [[4, 25]], crew: 'Həmyəlidən gələnlər 4 nəfər', sort: '' }),
  clone('Sİ-058', 202, {}),
  clone('Sİ-068', 203, {}),
  clone('Sİ-074', 204, {}),
  clone('Sİ-036', 205, {}),
  clone('Sİ-038', 206, { planQty: 10 }),
];
u.fwList = [...pend, ...u.fwList];
const tmp = join(tmpdir(), 'fw-complete-seed.json');
writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
process.env.SHOOMLA_OWNER_DATA = tmp;
const { chromium, openProto, protoNav } = await import('../a3-pl/gate/h.mjs');

/** The open complete dialog: card box, text lines, inputs, buttons with colours. */
const dialog = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const ov = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.42)');
    if (!ov) return null;
    const card = ov.firstElementChild;
    const r = card.getBoundingClientRect();
    const c = getComputedStyle(card);
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)} pad ${c.padding} maxH ${c.maxHeight}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...card.querySelectorAll('input, select')].filter(vis).map((i) => `${i.type}=${i.type === 'checkbox' ? i.checked : i.value}|${i.placeholder ?? ''}`),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => {
        const s = getComputedStyle(b);
        return `${b.innerText.trim() || b.title} ${s.backgroundColor} ${s.cursor}`;
      }),
    };
  });
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '130').map((e) => e.innerText.trim()).filter(Boolean));
const card = (p) => p.locator('.agri-modal-card').last();
const open = async (p, no) => {
  const row = p.locator('tr', { hasText: no }).first();
  await row.getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(500);
};
const close = async (p) => {
  await card(p).getByRole('button', { name: 'Bağla', exact: true }).click();
  await p.waitForTimeout(300);
};
const fill = async (p, ph, v, wait = 300) => {
  await card(p).getByPlaceholder(ph).first().fill(v);
  await p.waitForTimeout(wait);
};
const save = async (p, tag) => {
  await card(p).getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(250);
  show(`${tag} toasts`, await toasts(p));
};
const lines = async (p, re) => (await dialog(p))?.text.filter((t) => re.test(t));
const btn = async (p) => (await p.mouse.move(1, 1), await dialog(p))?.buttons.find((b) => b.startsWith('İşi tamamla'));

const browser = await chromium.launch();
if (process.argv[3] === 'role') {
  // Another role (owner sys user e-mail, e.g. kamran@agroshefa.az = «Operator (briqadir)» of Quba Bağı): spraying Sİ-202.
  try {
    const seed = JSON.parse(readFileSync(tmp, 'utf8'));
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    await ctx.addInitScript((s) => {
      if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
      for (const [k, v] of Object.entries(s)) if (k !== '_export') localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      sessionStorage.setItem('__seeded', '1');
    }, seed);
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
    await p.locator('input').first().fill(process.argv[4]);
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForTimeout(1500);
    await protoNav(p, width, 'Sahə işləri');
    await p.waitForTimeout(600);
    show('R0 Tamamla buttons', await p.getByRole('button', { name: 'Tamamla' }).count());
    if (await p.locator('tr', { hasText: 'Sİ-202' }).getByRole('button', { name: 'Tamamla' }).count()) {
      await open(p, 'Sİ-202');
      show('R1 spraying open', await dialog(p));
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Sahə işləri');
  await p.waitForTimeout(600);
  show('journal pending rows', await p.locator('tr', { hasText: /Sİ-20[1-6]/ }).count());

  // H: harvest Sİ-201
  await open(p, 'Sİ-201');
  show('H1 harvest open', await dialog(p));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  show('H2 after Escape open', Boolean(await dialog(p)));
  await p.mouse.click(5, 5);
  await p.waitForTimeout(200);
  show('H3 after outside click open', Boolean(await dialog(p)));
  await save(p, 'H4 save empty');
  show('H4 dialog', await lines(p, /sort|kq|Faktiki|CƏMİ/));
  await card(p).getByPlaceholder('sort axtar…').first().focus();
  await p.waitForTimeout(300);
  show('H5 sort picker items', (await dialog(p))?.text.slice(0, 40));
  await card(p).getByPlaceholder('sort axtar…').first().fill('zzz');
  await p.waitForTimeout(300);
  show('H5b no match', await lines(p, /Tapılmadı/));
  await card(p).getByPlaceholder('sort axtar…').first().fill('');
  await p.waitForTimeout(200);
  const item = card(p).locator('[data-selbox] div[style*="cursor: pointer"]').first();
  if (await item.count()) await item.click();
  await p.waitForTimeout(300);
  for (const v of ['0', '-5', '12,5', '1 200']) {
    await fill(p, 'kq *', v);
    show(`H6 qty «${v}»`, { l: await lines(p, /CƏMİ|Hər sətirdə|Adam-gün|Məhsuldarlıq|yığım pəncərə|Yığım bitdi/), btn: await btn(p) });
  }
  await card(p).getByRole('button', { name: '+ Sort əlavə et' }).click();
  await p.waitForTimeout(300);
  show('H7 two rows', { inputs: (await dialog(p))?.inputs, l: await lines(p, /CƏMİ|Hər sətirdə/), btn: await btn(p) });
  await close(p);

  // S: spraying with machine Sİ-202
  await open(p, 'Sİ-202');
  show('S1 spraying open', await dialog(p));
  const used = card(p).getByPlaceholder('sərf');
  if (await used.count()) {
    for (const v of ['', '0', '0,5', '999999']) {
      await used.first().fill(v);
      await p.waitForTimeout(300);
      show(`S2 used «${v}»`, { l: await lines(p, /sərf|anbar|material|Materialsız|DOZA|fakt|norma|yoxlan/i), btn: await btn(p) });
    }
    await used.first().fill('');
    await p.waitForTimeout(200);
    const noMat = card(p).getByText('Materialsız tamamla');
    if (await noMat.count()) {
      await noMat.click();
      await p.waitForTimeout(300);
      show('S3 no-material on', { inputs: (await dialog(p))?.inputs, btn: await btn(p) });
      await fill(p, 'Səbəb — məs. dərman sifarişlə birbaşa sahəyə gəlib', 'ab');
      show('S3 reason «ab»', await btn(p));
      await fill(p, 'Səbəb — məs. dərman sifarişlə birbaşa sahəyə gəlib', 'abc');
      show('S3 reason «abc»', await btn(p));
      await noMat.click();
      await p.waitForTimeout(200);
    }
    await used.first().fill('1');
    await p.waitForTimeout(200);
    await card(p).getByRole('button', { name: 'Sərf əlavə et' }).click();
    await p.waitForTimeout(300);
    show('S4 second row', (await dialog(p))?.inputs);
  }
  await fill(p, 'məs. 4', '4');
  show('S5 tanks 4', await lines(p, /Baraban|hər çənə|DOZA|fakt/i));
  await fill(p, 'məs. 1000', '0,5');
  show('S6 solution 0,5 L', await lines(p, /BÖYÜKDÜR|fakt|norma/i));
  await fill(p, 'məs. 1000', '1000');
  show('S6b solution 1000 L', await lines(p, /fakt|norma|Doza|kənar/i));
  const mh = card(p).getByPlaceholder('məs. 6.5');
  if (await mh.count()) {
    await mh.fill('6,5');
    await p.waitForTimeout(300);
    show('S7 machine hours 6,5', await lines(p, /Sürücü|Motor|günəmuzd/));
  }
  const fuel = card(p).getByPlaceholder('məs. 20');
  if (await fuel.count()) {
    await fuel.fill('999999');
    await p.waitForTimeout(300);
    show('S8 fuel 999999', { l: await lines(p, /çən|Çəndə|qalıq|Verilmə/i), btn: await btn(p) });
  }
  show('S9 full', await dialog(p));
  await close(p);

  // I: irrigation Sİ-203
  await open(p, 'Sİ-203');
  show('I1 irrigation open', await dialog(p));
  await save(p, 'I2 save without hours');
  await fill(p, 'məs. 4', '4');
  show('I3 hours 4', { l: await lines(p, /saat/), btn: await btn(p) });
  const fert = card(p).getByText('Suya gübrə / dərman qatılıb (fertiqasiya)');
  if (await fert.count()) {
    await fert.click();
    await p.waitForTimeout(300);
    show('I4 fert on', await dialog(p));
  }
  await close(p);

  // P: piece pay Sİ-204
  await open(p, 'Sİ-204');
  show('P1 piece open', await dialog(p));
  for (const v of ['10', '0']) {
    await fill(p, 'məs. 250', v);
    show(`P2 fact «${v}»`, { l: await lines(p, /ağac|₼|cərgə/), btn: await btn(p) });
  }
  await fill(p, 'məs. 250', '10');
  for (const v of ['1-5', '1-2 4-6', 'x', '1-999']) {
    await fill(p, 'məs. 1-25 — yazsanız ağac sayı dəqiq olur', v);
    show(`P3 rows «${v}»`, await lines(p, /ağac|cərgə/));
  }
  await fill(p, 'məs. 1-25 — yazsanız ağac sayı dəqiq olur', '1-5');
  const trees = card(p).locator('input[style*="solid rgb(22, 163, 74)"]');
  if (await trees.count()) {
    await trees.first().fill('7');
    await p.waitForTimeout(300);
    show('P4 trees manual 7', await lines(p, /əl ilə|ağac|₼/));
  }
  await card(p).getByRole('button', { name: 'Hər işçiyə ayrıca' }).click();
  await p.waitForTimeout(300);
  show('P5 each mode', await dialog(p));
  await close(p);

  // O: observation Sİ-205
  await open(p, 'Sİ-205');
  show('O1 observation open', await dialog(p));
  await save(p, 'O2 save without note');
  show('O2 dialog', await lines(p, /Müşahidə|nəticə/));
  await card(p).getByRole('button', { name: 'Yarımçıq' }).click();
  await p.waitForTimeout(200);
  show('O3 half', (await dialog(p))?.buttons);
  await close(p);

  // M: measured with plan qty Sİ-206
  await open(p, 'Sİ-206');
  show('M1 measured open', await dialog(p));
  await save(p, 'M2 save empty');
  show('M2 missing', await lines(p, /Faktiki kəmiyyət/));
  await card(p).getByRole('button', { name: 'Plan qədər' }).click();
  await p.waitForTimeout(300);
  show('M3 plan fill', (await dialog(p))?.inputs);
  const full = card(p).getByRole('button', { name: /Bütün kvartal|Hədəf cərgələr/ });
  if (await full.count()) {
    await full.click();
    await p.waitForTimeout(300);
    show('M4 full fill', (await dialog(p))?.inputs);
  }
  for (const v of ['2,5', '99999', '-3', '0', '1']) {
    await fill(p, 'məs. 250', v);
    show(`M5 qty «${v}»`, { inputs: (await dialog(p))?.inputs.slice(0, 1), l: await lines(p, /Cərgə|cərgə var|Adam-gün|Məhsuldarlıq/), btn: await btn(p) });
  }
  if (doFinalize) {
    await fill(p, 'məs. 250', '10');
    const tap = card(p).getByPlaceholder('işçi axtar…');
    if (await tap.count()) {
      for (let i = 0; i < (await tap.count()); i++) {
        await tap.nth(i).focus();
        await p.waitForTimeout(250);
        const it = card(p).locator('[data-selbox] div[style*="cursor: pointer"]').first();
        if (await it.count()) await it.click();
        await p.waitForTimeout(250);
      }
    }
    const nr = card(p).getByPlaceholder('Səbəb * — məs. yağış yağdı, torpaq ağır idi');
    if (await nr.count()) await nr.fill('yağış yağdı');
    await p.waitForTimeout(300);
    show('M6 before save', await dialog(p));
    await save(p, 'M6 finalize');
    show('M6 dialog open', Boolean(await dialog(p)));
    show('M6 journal row', await p.locator('tr', { hasText: 'Sİ-206' }).first().innerText());
  } else {
    await close(p);
  }
} finally {
  await browser.close();
}
