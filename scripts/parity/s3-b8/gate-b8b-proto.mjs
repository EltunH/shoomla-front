// S3 B8b gate round 1, prototype side: load cards of lot sales (owner data, Quba Bağı) in their edge states.
// Modes: base (as exported), edge (GS-030 take of a sort the lot lacks = lot sort without maya; GS-029 take of a lot that
// is gone; GS-016 product renamed so the kg outside the lot has no sort maya; GS-015 takes 1499,996 of 1500 kq = rest
// 0,004 kq), season (LT-001 dated 2025-09-01: season of GS-015 / GS-016), close (close GS-016 and read the frozen card).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b8/gate-b8b-proto.mjs [mode] [width] [email]
import { chromium, openFin, modal, show, toasts } from '../fin-a/lib.mjs';

const mode = process.argv[2] ?? 'base';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4];
const byDoc = (u, doc) => u.userFin.find((r) => r.docNo === doc);
const mutate = (u) => {
  if (mode === 'edge') {
    byDoc(u, 'GS-030').lotTake[0].sort = 'Zzz';
    byDoc(u, 'GS-029').lotTake[0].lotId = 'LT-999';
    byDoc(u, 'GS-016').product = 'Zzz alma';
    byDoc(u, 'GS-015').lotTake[0].qty = 1499.996;
  }
  if (mode === 'season') u.userLots.find((L) => L.id === 'LT-001').date = '2025-09-01';
};
const docs = { base: ['GS-016', 'GS-015', 'GS-030', 'GS-029'], edge: ['GS-030', 'GS-029', 'GS-016', 'GS-015'], season: ['GS-015', 'GS-016'], close: ['GS-016'] }[mode];

const browser = await chromium.launch();
try {
  const p = await openFin(browser, width, { tab: 'Göndərmələr', farm: 'Quba Bağı', mutate, ...(email ? { email } : {}) });
  await p.getByText('Hamısı', { exact: false }).first().click().catch(() => {});
  await p.waitForTimeout(600);
  const sel = p.locator('select').filter({ hasText: 'Bütün sezonlar' }).first();
  show('season options', await sel.evaluate((s) => [...s.options].map((o) => o.text)).catch(() => null));
  if (mode === 'season') {
    for (const opt of ['Sezon 2025', 'Sezon 2026']) {
      await sel.selectOption({ label: opt }).catch(() => {});
      await p.waitForTimeout(500);
      const rows = await p.locator('tr').allInnerTexts();
      show(`${opt} rows`, rows.map((r) => r.split('\n')[0].trim()).filter((r) => /GS-01[56]/.test(r)));
    }
    await sel.selectOption({ label: 'Bütün sezonlar' }).catch(() => {});
    await p.waitForTimeout(400);
  }
  for (const doc of docs) {
    const row = p.locator('tr').filter({ hasText: doc }).first();
    show(`L ${doc} row`, (await row.innerText().catch(() => '')).replace(/\s+/g, ' '));
    show(`L ${doc} title`, await row.getAttribute('title').catch(() => null));
    await row.click().catch(() => {});
    await p.waitForTimeout(700);
    const m = await modal(p);
    const t = m?.text ?? [];
    const a = t.indexOf('₼/KQ');
    const b = t.findIndex((x) => /^CANLI hesabdır|^SONLANDIRILIB —/.test(x));
    show(`C ${doc} rows`, t.slice(a + 1, b));
    show(`C ${doc} buttons`, m?.buttons);
    if (mode === 'close') {
      await p.getByText('Göndərməni sonlandır', { exact: true }).click();
      await p.waitForTimeout(500);
      show('confirm', (await modal(p))?.text);
      await p.getByText('Təsdiqlə', { exact: true }).click();
      await p.waitForTimeout(700);
      show('toasts', await toasts(p));
      const m2 = await modal(p);
      const t2 = m2?.text ?? [];
      show(`C ${doc} frozen`, t2.slice(t2.indexOf('₼/KQ') + 1, t2.findIndex((x) => /^SONLANDIRILIB —/.test(x))));
      show(`C ${doc} title`, t2.find((x) => /PARTİYA KARTI/.test(x)));
    }
    await p.getByRole('button', { name: 'Bağla' }).last().click().catch(() => {});
    await p.waitForTimeout(400);
    if (mode === 'close') {
      show(`L ${doc} row after close`, (await p.locator('tr').filter({ hasText: doc }).first().innerText().catch(() => '')).replace(/\s+/g, ' '));
    }
  }
} finally {
  await browser.close();
}
