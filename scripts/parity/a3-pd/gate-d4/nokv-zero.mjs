// A3-PD D4 gate round 1: rangeBad with no kvartal («1–0», P:16926) and the «same» replant note (P:13398-13399).
// Prototype: the owner orchard «Test» has no kvartal; the zero-live state is reached by adding one loss of 70 on
// Rozblov row 20 (e3) to the owner data in this tab only. App: yeni@ (no kvartal); zero live on mock Fuji 60-61.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/nokv-zero.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { banners, d, fill, short, show } from './g.mjs';
import { protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const A = side === 'app';
const browser = await chromium.launch();
const b = async (p, tag) => show(tag, short(await banners(p, side)));
try {
  // No kvartal.
  const p = await openPlantings(browser, side, 1280, A ? 'yeni@shoomla.az' : undefined);
  await openHeaderCreate(p, side);
  if (!A) {
    await d(p, side).locator('select').filter({ hasText: 'Quba Bağı' }).first().selectOption({ label: 'Test' });
    await p.waitForTimeout(800);
  }
  show('N0 kvartal field', await d(p, side).getByPlaceholder('kvartal axtar…').first().inputValue().catch(() => 'none'));
  await b(p, 'N1 no kvartal, no rows');
  await fill(p, side, 0, '1', '5', '');
  await b(p, 'N2 no kvartal, 1-5');
  await fill(p, side, 0, '', '', '3');
  await b(p, 'N3 no kvartal, only trees 3');
  await p.context().close();

  // Zero live after losses.
  const q = await openPlantings(browser, side, 1280);
  if (!A) {
    await q.evaluate(() => {
      const u = JSON.parse(localStorage.getItem('agriUserData.v1'));
      u.userLosses = [...(u.userLosses || []), { id: 'gate-d4-l1', ekmeId: 'e3', row: 20, qty: 70, date: '2026-10-01', reason: 'gate D4' }];
      localStorage.setItem('agriUserData.v1', JSON.stringify(u));
    });
    await q.reload();
    await q.waitForTimeout(1200);
    const login = q.getByRole('button', { name: 'Daxil ol' });
    if (await login.isVisible().catch(() => false)) {
      await login.click();
      await q.waitForTimeout(1500);
    }
    await protoNav(q, 1280);
  }
  await openHeaderCreate(q, side);
  await pick(q, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  const [sort, rows, other] = A ? ['Fuji', ['60', '61'], ['60', '62']] : ['Rozblov', ['20', '20'], ['20', '21']];
  await pick(q, side, 'sort axtar…', sort);
  await fill(q, side, 0, ...rows, '');
  await b(q, `Z1 ${sort} ${rows.join('-')} (all lost)`);
  await fill(q, side, 0, ...other, '');
  await b(q, `Z2 ${sort} ${other.join('-')}`);
  await pick(q, side, 'sort axtar…', 'Gala');
  await fill(q, side, 0, ...rows, '');
  await b(q, `Z3 Gala ${rows.join('-')}`);
} finally {
  await browser.close();
}
