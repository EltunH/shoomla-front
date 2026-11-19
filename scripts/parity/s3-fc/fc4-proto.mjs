// S3 FC4 (group FC, audit F2-07, owner OQ-15): weights in tons from 1 000 kq on the lot and shipment screens of the
// prototype with the owner's data: lot list «İlkin / Qalıq», lot card sort table and «QALIQ» total, the lot form
// «Cəmi», shipments «Çəki», the expense drawer lot / shipment link chips and options.
// Maps: wiki/prototype/Finance Lots Logic.md §1-§3, Finance Lots Dialogs Logic.md, Finance Shipments Logic.md,
// Finance Expense Drawer Logic.md (qtyKgStr P:8212).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-fc/fc4-proto.mjs [width] [part]
//   part: lots | form | ship | links | all (default)
import { chromium, openFin, finTab, modal, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const rows = (p) => p.locator('main tr.agri-row, main tbody tr').evaluateAll((r) => r.slice(0, 14).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 170)));

try {
  if (on('lots')) {
    for (const farm of ['Quba Bağı', 'Bütün bağlar']) {
      const p = await openFin(browser, width, { tab: 'Saxlama lotları', farm });
      show(`L ${farm} rows`, await rows(p));
      if (farm === 'Quba Bağı') {
        await p.locator('main tr', { hasText: 'LT-001' }).first().click(); await wait(p, 600);
        const t = (await modal(p))?.text ?? [];
        const i = t.indexOf('SORT');
        show('L LT-001 sort table', t.slice(i, i + 16));
        const j = t.lastIndexOf('QALIQ');
        show('L LT-001 QALIQ total', t.slice(j, j + 3));
        const k = t.findIndex((x) => /^İstehsal —/.test(x));
        show('L LT-001 production row', t.slice(k, k + 3));
      }
      await p.context().close();
    }
  }

  if (on('form')) {
    const p = await openFin(browser, width, { tab: 'Saxlama lotları', farm: 'Quba Bağı' });
    await p.getByRole('button', { name: /Yeni lot/ }).first().click(); await wait(p, 600);
    const kq = p.locator('input[placeholder="kq *"]').first();
    for (const v of ['2.5', '999', '1000', '1500', '1234.567', '999999']) {
      await kq.fill(v); await wait(p, 250);
      show(`F qty «${v}»`, (await modal(p))?.text?.filter((x) => /^Cəmi:|sərbəst:/.test(x)));
    }
    await p.context().close();
  }

  if (on('ship')) {
    for (const farm of ['Quba Bağı', 'Bütün bağlar']) {
      const p = await openFin(browser, width, { tab: 'Göndərmələr', farm });
      show(`S ${farm} rows`, await rows(p));
      await p.context().close();
    }
  }

  if (on('links')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await p.getByRole('button', { name: /Yeni məsrəf/ }).first().click(); await wait(p, 700);
    const selects = p.locator('.agri-drawer-body select');
    const n = await selects.count();
    for (let i = 0; i < n; i += 1) {
      const opts = await selects.nth(i).locator('option').evaluateAll((o) => o.map((x) => x.textContent.trim()));
      if (opts.some((o) => /^(GS|LT)-\d+/.test(o))) show(`K select ${i} options`, opts.slice(0, 12));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
