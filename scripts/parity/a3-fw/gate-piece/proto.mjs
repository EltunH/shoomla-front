// Gate FW-04, prototype side: the detail «İŞƏ GÖRƏ ÖDƏNİŞ» block in every state, plus the card at this width.
// Seeds clones of owner Sİ-074 (f1, 05.11.2026) into a temp copy of the owner export:
//   Sİ-301 pending (rows «1-4»), Sİ-302 yarımçıq, Sİ-303 done manual trees (1000 of calc 1050), Sİ-304 done unit «cərgə»
//   12.5 × 1.5, Sİ-305 pending no unit (vahid), Sİ-306 done split (one empty name), Sİ-307 done trees without calc,
//   Sİ-308 done rate missing, Sİ-309 done unit «cərgə» qty 0.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-piece/proto.mjs [width] [docs,comma] [email]
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readBlock, readCard, brief, show } from './measure.mjs';

const width = Number(process.argv[2] ?? 1280);
const docs = (process.argv[3] ?? 'Sİ-074,Sİ-301,Sİ-302,Sİ-303,Sİ-304,Sİ-305,Sİ-306,Sİ-307,Sİ-308,Sİ-309').split(',');
const email = process.argv[4] ?? '';
const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
const base = u.fwList.find((w) => w.docNo === 'Sİ-074');
const { actual, actualQty, pieceQty, pieceTreesCalc, pieceTreesRows, ...bare } = base;
const clone = (n, patch) => ({ ...base, id: `93${n}0000000000-0`, docNo: `Sİ-${n}`, date: '05.11.2026', groupId: Number(`93${n}0000000000`), ...patch });
const pend = [
  { ...clone(301, {}), ...{ actual: '', status: 'gözləyir' }, actualQty: undefined, pieceQty: undefined, pieceTreesCalc: undefined, pieceTreesRows: undefined, rows: '1-4' },
  clone(302, { status: 'yarımçıq' }),
  clone(303, { pieceQty: 1000, pieceTreesManual: 1000, pieceTreesCalc: 1050 }),
  clone(304, { pieceUnit: 'cərgə', pieceRate: 1.5, pieceQty: 12.5, actualQty: 12.5, pieceTreesRows: '', rows: '' }),
  { ...bare, id: '93305-0', docNo: 'Sİ-305', date: '05.11.2026', status: 'gözləyir', actual: '', pieceUnit: undefined },
  clone(306, { pieceSplit: [{ name: 'Akif', qty: 600, amount: 180 }, { name: '', qty: 450, amount: 135.5 }], pieceQty: 1050 }),
  clone(307, { pieceTreesCalc: undefined }),
  clone(308, { pieceRate: undefined }),
  clone(309, { pieceUnit: 'cərgə', pieceQty: 0, actualQty: 3, pieceTreesRows: '' }),
];
u.fwList = [...pend, ...u.fwList];
const tmp = join(tmpdir(), 'fw-gate-piece-seed.json');
writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
process.env.SHOOMLA_OWNER_DATA = tmp;
const { chromium, protoNav } = await import('../../a3-pl/gate/h.mjs');
const { openProto } = await import('../../a3-sz/gate-s1/lib.mjs');

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, { noNav: true, email });
  await protoNav(p, width, 'Sahə işləri');
  for (const no of docs) {
    const row = p.locator('tr', { hasText: no }).first();
    if (!(await row.count())) {
      show(no, 'row not in journal');
      continue;
    }
    await row.click();
    await p.waitForTimeout(600);
    const b = await readBlock(p);
    const c = await readCard(p);
    show(`${no} brief`, brief(b));
    show(`${no} card`, c && { w: c.w, h: c.h, pad: c.pad, border: c.border, headBottom: c.headBottom, overflowX: c.scrollW > c.clientW });
    if (b) show(`${no} block`, { head: b.head, box: b.box, grid: b.grid, cell0: b.cells[0], bar: b.bar, split: b.split, fin: b.fin, next: b.next });
    if (b && c) show(`${no} gap header→block head`, b.head.y - c.headBottom);
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
    await p.waitForTimeout(300);
  }
} finally {
  await browser.close();
}
