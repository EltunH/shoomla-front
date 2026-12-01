// Gate BG4 closeout G-36: the prototype's «Tamamla» piece rows on a tree-paid line (P:14967-14978): the warning text
// for «0», «0-5», «05», «abc», «5-3x», «1-5», empty, and whether «İşi tamamla» completes with an unreadable token.
// Seeds the pending piece clone Sİ-204 (of Sİ-074) the same way as scripts/parity/fw/complete.mjs.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/closeout/g36-proto.mjs [width]
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
const base = u.fwList.find((w) => w.docNo === 'Sİ-074');
const { actual, actualQty, diff, pieceQty, pieceSplit, pieceTreesCalc, cancelled, attendees, ...rest } = base;
const pending = { ...rest, id: '920400000000000-0', docNo: 'Sİ-204', status: 'gözləyir', date: '05.11.2026', groupId: 920400000000000, groupN: 1, wageShare: undefined };
u.fwList = [pending, ...u.fwList];
const tmp = join(tmpdir(), 'g36-proto-seed.json');
writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
process.env.SHOOMLA_OWNER_DATA = tmp;
const { chromium, openProto, protoNav } = await import('../../a3-pl/gate/h.mjs');

const card = (p) => p.locator('.agri-modal-card').last();
const text = (p) => card(p).evaluate((c) => c.innerText.split('\n').map((t) => t.trim()).filter(Boolean)).catch(() => null);
const rowsPh = 'məs. 1-25 — yazsanız ağac sayı dəqiq olur';
const open = async (p) => {
  await p.locator('tr', { hasText: 'Sİ-204' }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(500);
};
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Sahə işləri');
  await p.waitForTimeout(600);
  await open(p);
  show('pending row unit lines', ((await text(p)) ?? []).filter((t) => /ağac|cərgə|Hədəf/.test(t)).slice(0, 6));
  await card(p).getByPlaceholder('məs. 250').first().fill('10');
  await p.waitForTimeout(300);
  for (const v of ['', '0', '0-5', '05', 'abc', '5-3x', '1-5']) {
    await card(p).getByPlaceholder(rowsPh).first().fill(v);
    await p.waitForTimeout(300);
    show(`rows «${v}»`, ((await text(p)) ?? []).filter((t) => /Cərgələr:|ağac|anlaşılmadı|cərgə var/.test(t)).slice(0, 3));
  }
  // An unreadable token, then «İşi tamamla»: does the line complete?
  await card(p).getByPlaceholder(rowsPh).first().fill('abc');
  await p.waitForTimeout(300);
  // The wage persons and a below-norm reason, as scripts/parity/fw/complete.mjs «finalize» does.
  const tap = card(p).getByPlaceholder('işçi axtar…');
  for (let i = 0; i < (await tap.count()); i++) {
    await tap.nth(i).focus();
    await p.waitForTimeout(250);
    const it = card(p).locator('[data-selbox] div[style*="cursor: pointer"]').first();
    if (await it.count()) await it.click();
    await p.waitForTimeout(250);
  }
  const nr = card(p).getByPlaceholder('Səbəb * — məs. yağış yağdı, torpaq ağır idi');
  if (await nr.count()) await nr.fill('yağış yağdı');
  await p.waitForTimeout(300);
  show('before save, rows «abc»', ((await text(p)) ?? []).filter((t) => /Cərgələr:|anlaşılmadı|Səbəb|Tapşır|Ödəyən/.test(t)).slice(0, 6));
  await card(p).getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(300);
  show('toasts', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '130').map((e) => e.innerText.trim()).filter(Boolean)));
  await p.waitForTimeout(500);
  show('after «İşi tamamla» with «abc»: dialog open', (await p.locator('.agri-modal-card').count()) > 0);
  show('row Sİ-204', (await p.locator('tr', { hasText: 'Sİ-204' }).first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160));
} finally {
  await browser.close();
}
