// Gate FW-02 / FW-03 round 2, prototype side: a one-sort harvest of 1500 kq (behaviour table row «completing a harvest
// of 1 500 kq»), a cancel with a padded reason, and the text search for «—», «4000 kq», «1500», «0 cərgə».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-fact/proto2.mjs [width]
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
u.fwList = [clone('Sİ-035', 208, harvestPatch), clone('Sİ-036', 209, {}), ...u.fwList];
const tmp = join(tmpdir(), 'fw-gate-fact-seed2.json');
writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
process.env.SHOOMLA_OWNER_DATA = tmp;
const { chromium, openProto, protoNav } = await import('../../a3-pl/gate/h.mjs');

const card = (p) => p.locator('.agri-modal-card').last();
const factOf = (p, no) =>
  p.evaluate((no) => {
    const tr = [...document.querySelectorAll('tr')].find((r) => r.innerText.includes(no));
    if (!tr) return null;
    const heads = [...tr.closest('table').rows[0].cells].map((h) => h.innerText.trim().toUpperCase());
    return tr.children[heads.findIndex((h) => h.includes('FAKT'))].innerText;
  }, no);

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Sahə işləri');
  await p.waitForTimeout(700);
  const clearBtn = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clearBtn.count()) await clearBtn.first().click();
  await p.waitForTimeout(400);

  // H: one sort, 1500 kq
  await p.locator('tr', { hasText: 'Sİ-208' }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(500);
  const inp = card(p).getByPlaceholder('sort axtar…').first();
  await inp.focus();
  await p.waitForTimeout(300);
  await card(p).locator('[data-selbox] div[style*="cursor: pointer"]').first().click();
  await card(p).getByPlaceholder('kq *').first().fill('1500');
  const tap = card(p).getByPlaceholder('işçi axtar…');
  for (let i = 0; i < (await tap.count()); i++) {
    await tap.nth(i).focus();
    await p.waitForTimeout(200);
    const it = card(p).locator('[data-selbox] div[style*="cursor: pointer"]').first();
    if (await it.count()) await it.click();
  }
  const els = card(p).locator('input[placeholder*="Səbəb"], textarea[placeholder*="Səbəb"], input[placeholder*="səbəb"], textarea[placeholder*="səbəb"]');
  for (let i = 0; i < (await els.count()); i++) if ((await els.nth(i).isVisible()) && !(await els.nth(i).inputValue())) await els.nth(i).fill('gate səbəb');
  await card(p).getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(600);
  show('H open', await p.locator('.agri-modal-card').count());
  show('H fact Sİ-208', await factOf(p, 'Sİ-208'));

  // C: cancel Sİ-209 with a padded reason
  const row = p.locator('tr', { hasText: 'Sİ-209' }).first();
  await row.locator('button[title^="Səhər planını ləğv et"]').first().click();
  await p.waitForTimeout(400);
  const reason = card(p).locator('input, textarea').first();
  await reason.fill('  Külək güclü  ');
  await card(p).getByRole('button', { name: /Ləğv et/ }).last().click();
  await p.waitForTimeout(500);
  show('C fact Sİ-209', JSON.stringify(await factOf(p, 'Sİ-209')));

  const q = p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…');
  const docs = () => p.evaluate(() => [...document.querySelectorAll('tr')].filter((r) => /Sİ-\d+/.test(r.innerText) && r.offsetParent).map((r) => r.innerText.match(/Sİ-\d+/)[0]));
  for (const v of ['—', '4000 kq', '1500', '1500 kq (golden', '0 cərgə', 'Külək güclü']) {
    await q.fill(v);
    await p.waitForTimeout(300);
    const d = await docs();
    show(`Q «${v}»`, { n: d.length, docs: d.slice(0, 6) });
  }
  await q.fill('');
  await p.waitForTimeout(300);
  const pend = await p.evaluate(() => [...document.querySelectorAll('tr')].filter((r) => /gözləyir/.test(r.innerText) && r.offsetParent).length);
  show('pending rows visible', pend);
} finally {
  await browser.close();
}
